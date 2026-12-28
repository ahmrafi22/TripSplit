import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';
import { fetchMemberIds, parseExpense } from '@/backend/lib/expenses';
import { readBody } from '@/backend/lib/http';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; expenseId: string }> }
) {
  const { id, expenseId } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: existing } = await supabase
    .from('expenses')
    .select('created_by')
    .eq('id', expenseId)
    .eq('trip_id', id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
  }

  if (existing.created_by !== user.id) {
    return NextResponse.json({ error: 'Not your expense' }, { status: 403 });
  }

  const { memberIds, error: mErr } = await fetchMemberIds(supabase, id);
  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  const { input, error: inputError } = parseExpense(await readBody(request), memberIds);
  if (!input) {
    return NextResponse.json({ error: inputError }, { status: 400 });
  }
  const { title, category, amount, payers, split } = input;

  const [oldPayers, oldSplits] = await Promise.all([
    supabase.from('expense_payers').select('id').eq('expense_id', expenseId),
    supabase.from('expense_splits').select('id').eq('expense_id', expenseId),
  ]);
  const readErr = oldPayers.error || oldSplits.error;
  if (readErr) {
    return NextResponse.json({ error: readErr.message }, { status: 500 });
  }

  // Write the new rows before removing the old ones, so a failed insert
  // can be undone and never leaves the expense without payers or splits.
  const newPayers = await supabase
    .from('expense_payers')
    .insert(payers.map((p) => ({ expense_id: expenseId, member_id: p.id, amount: p.amount })))
    .select('id');

  if (newPayers.error) {
    return NextResponse.json({ error: newPayers.error.message }, { status: 500 });
  }

  const newSplits = await supabase
    .from('expense_splits')
    .insert(split.map((memberId) => ({ expense_id: expenseId, member_id: memberId })))
    .select('id');

  if (newSplits.error) {
    await supabase.from('expense_payers').delete().in('id', newPayers.data.map((r) => r.id));
    return NextResponse.json({ error: newSplits.error.message }, { status: 500 });
  }

  const { error: dpErr } = await supabase
    .from('expense_payers')
    .delete()
    .in('id', oldPayers.data!.map((r) => r.id));

  if (dpErr) {
    return NextResponse.json({ error: dpErr.message }, { status: 500 });
  }

  const { error: dsErr } = await supabase
    .from('expense_splits')
    .delete()
    .in('id', oldSplits.data!.map((r) => r.id));

  if (dsErr) {
    return NextResponse.json({ error: dsErr.message }, { status: 500 });
  }

  // Last, because this is the change that tells other devices to refetch
  const { error: uErr } = await supabase
    .from('expenses')
    .update({ title, category, amount })
    .eq('id', expenseId);

  if (uErr) {
    return NextResponse.json({ error: uErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; expenseId: string }> }
) {
  const { id, expenseId } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: existing } = await supabase
    .from('expenses')
    .select('created_by')
    .eq('id', expenseId)
    .eq('trip_id', id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
  }

  if (existing.created_by !== user.id) {
    return NextResponse.json({ error: 'Not your expense' }, { status: 403 });
  }

  const { error: dErr } = await supabase
    .from('expenses')
    .delete()
    .eq('id', expenseId);

  if (dErr) {
    return NextResponse.json({ error: dErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
