import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';
import { fetchExpenses, fetchMemberIds, parseExpense } from '@/backend/lib/expenses';
import { readBody } from '@/backend/lib/http';
import { saveExpense } from '@/backend/lib/saveExpense';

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

  const expenseId = crypto.randomUUID();
  const now = new Date();
  const saved = await saveExpense(supabase, {
    ...input,
    id: expenseId,
    tripId: id,
    userId: user.id,
    isNew: true,
    createdAt: now,
    editedAt: now,
  });

  if (saved.result === 'failed') {
    return NextResponse.json({ error: saved.error.message }, { status: 500 });
  }

  return NextResponse.json({
    expense: { ...input, id: expenseId, ts: now.getTime(), created_by: user.id },
  });
}
