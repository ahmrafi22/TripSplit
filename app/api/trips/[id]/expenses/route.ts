import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';
import { fetchExpenses, fetchMemberIds, parseExpense } from '@/backend/lib/expenses';
import { readBody } from '@/backend/lib/http';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { expenses, error } = await fetchExpenses(supabase, id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ expenses });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { memberIds, error: mErr } = await fetchMemberIds(supabase, id);
  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }
  if (memberIds.size === 0) {
    return NextResponse.json({ error: 'Not a member of this trip' }, { status: 403 });
  }

  const { input, error: inputError } = parseExpense(await readBody(request), memberIds);
  if (!input) {
    return NextResponse.json({ error: inputError }, { status: 400 });
  }
  const { title, category, amount, payers, split } = input;

  const { data: expense, error: eErr } = await supabase
    .from('expenses')
    .insert({
      trip_id: id,
      title,
      category,
      amount,
      created_by: user.id,
    })
    .select()
    .single();

  if (eErr) {
    return NextResponse.json({ error: eErr.message }, { status: 500 });
  }

  const { error: pErr } = await supabase
    .from('expense_payers')
    .insert(payers.map((p) => ({ expense_id: expense.id, member_id: p.id, amount: p.amount })));

  if (pErr) {
    await supabase.from('expenses').delete().eq('id', expense.id);
    return NextResponse.json({ error: pErr.message }, { status: 500 });
  }

  const { error: sErr } = await supabase
    .from('expense_splits')
    .insert(split.map((memberId) => ({ expense_id: expense.id, member_id: memberId })));

  if (sErr) {
    await supabase.from('expenses').delete().eq('id', expense.id);
    return NextResponse.json({ error: sErr.message }, { status: 500 });
  }

  return NextResponse.json({
    expense: {
      id: expense.id,
      title: expense.title,
      category: expense.category,
      amount: Number(expense.amount),
      ts: new Date(expense.created_at).getTime(),
      created_by: expense.created_by,
      payers,
      split,
    },
  });
}
