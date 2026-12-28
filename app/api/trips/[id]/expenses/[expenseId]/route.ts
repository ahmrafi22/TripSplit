import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';
import { fetchMemberIds, parseExpense } from '@/backend/lib/expenses';
import { readBody } from '@/backend/lib/http';
import { deleteExpense, saveExpense } from '@/backend/lib/saveExpense';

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

  const now = new Date();
  const saved = await saveExpense(supabase, {
    ...input,
    id: expenseId,
    tripId: id,
    userId: user.id,
    isNew: false,
    createdAt: now,
    editedAt: now,
  });

  if (saved.result === 'failed') {
    return NextResponse.json({ error: saved.error.message }, { status: 500 });
  }
  if (saved.result === 'gone') {
    return NextResponse.json({ error: 'Expense not found' }, { status: 404 });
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

  const dErr = await deleteExpense(supabase, expenseId, user.id);

  if (dErr) {
    return NextResponse.json({ error: dErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
