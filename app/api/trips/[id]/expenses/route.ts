import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';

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

  const { data: expenseRows, error: eErr } = await supabase
    .from('expenses')
    .select('*')
    .eq('trip_id', id)
    .order('created_at', { ascending: false });

  if (eErr) {
    return NextResponse.json({ error: eErr.message }, { status: 500 });
  }

  const expenseIds = expenseRows.map((e: any) => e.id);

  const { data: payerRows } = await supabase
    .from('expense_payers')
    .select('*')
    .in('expense_id', expenseIds.length > 0 ? expenseIds : ['none']);

  const { data: splitRows } = await supabase
    .from('expense_splits')
    .select('*')
    .in('expense_id', expenseIds.length > 0 ? expenseIds : ['none']);

  const payersByExpense: Record<string, { id: string; amount: number }[]> = {};
  (payerRows || []).forEach((p: any) => {
    if (!payersByExpense[p.expense_id]) payersByExpense[p.expense_id] = [];
    payersByExpense[p.expense_id].push({ id: p.member_id, amount: Number(p.amount) });
  });

  const splitsByExpense: Record<string, string[]> = {};
  (splitRows || []).forEach((s: any) => {
    if (!splitsByExpense[s.expense_id]) splitsByExpense[s.expense_id] = [];
    splitsByExpense[s.expense_id].push(s.member_id);
  });

  const expenses = expenseRows.map((e: any) => ({
    id: e.id,
    title: e.title,
    category: e.category,
    amount: Number(e.amount),
    ts: new Date(e.created_at).getTime(),
    created_by: e.created_by,
    payers: payersByExpense[e.id] || [],
    split: splitsByExpense[e.id] || [],
  }));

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

  const body = await request.json();
  const { title, category, amount, payers, split } = body;

  if (!title || !amount || !payers || !split) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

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

  const payerInserts = payers.map((p: { id: string; amount: number }) => ({
    expense_id: expense.id,
    member_id: p.id,
    amount: p.amount,
  }));

  const { error: pErr } = await supabase
    .from('expense_payers')
    .insert(payerInserts);

  if (pErr) {
    await supabase.from('expenses').delete().eq('id', expense.id);
    return NextResponse.json({ error: pErr.message }, { status: 500 });
  }

  const splitInserts = split.map((memberId: string) => ({
    expense_id: expense.id,
    member_id: memberId,
  }));

  const { error: sErr } = await supabase
    .from('expense_splits')
    .insert(splitInserts);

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
