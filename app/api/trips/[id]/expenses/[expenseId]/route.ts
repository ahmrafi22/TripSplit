import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';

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

  const body = await request.json();
  const { title, category, amount, payers, split } = body;

  const { error: uErr } = await supabase
    .from('expenses')
    .update({ title, category, amount })
    .eq('id', expenseId);

  if (uErr) {
    return NextResponse.json({ error: uErr.message }, { status: 500 });
  }

  const { error: dpErr } = await supabase
    .from('expense_payers')
    .delete()
    .eq('expense_id', expenseId);

  if (dpErr) {
    return NextResponse.json({ error: dpErr.message }, { status: 500 });
  }

  const { error: dsErr } = await supabase
    .from('expense_splits')
    .delete()
    .eq('expense_id', expenseId);

  if (dsErr) {
    return NextResponse.json({ error: dsErr.message }, { status: 500 });
  }

  const payerInserts = payers.map((p: { id: string; amount: number }) => ({
    expense_id: expenseId,
    member_id: p.id,
    amount: p.amount,
  }));

  const { error: pErr } = await supabase
    .from('expense_payers')
    .insert(payerInserts);

  if (pErr) {
    return NextResponse.json({ error: pErr.message }, { status: 500 });
  }

  const splitInserts = split.map((memberId: string) => ({
    expense_id: expenseId,
    member_id: memberId,
  }));

  const { error: sErr } = await supabase
    .from('expense_splits')
    .insert(splitInserts);

  if (sErr) {
    return NextResponse.json({ error: sErr.message }, { status: 500 });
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