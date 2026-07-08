import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Verify user is a member of this trip
  const { data: membership } = await supabase
    .from('trip_members')
    .select('id')
    .eq('trip_id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!membership) {
    return NextResponse.json({ error: 'Not a member of this trip' }, { status: 403 });
  }

  // Get all expense IDs for this trip
  const { data: expenseRows } = await supabase
    .from('expenses')
    .select('id')
    .eq('trip_id', id);

  const expenseIds = (expenseRows || []).map((e: any) => e.id);

  // Delete expense_splits for these expenses
  if (expenseIds.length > 0) {
    await supabase.from('expense_splits').delete().in('expense_id', expenseIds);
    await supabase.from('expense_payers').delete().in('expense_id', expenseIds);
  }

  // Delete expenses
  await supabase.from('expenses').delete().eq('trip_id', id);

  // Delete trip_members
  await supabase.from('trip_members').delete().eq('trip_id', id);

  // Delete the trip itself
  const { error: dErr } = await supabase.from('trips').delete().eq('id', id);

  if (dErr) {
    return NextResponse.json({ error: dErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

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

  const { data: membership } = await supabase
    .from('trip_members')
    .select('id')
    .eq('trip_id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!membership) {
    return NextResponse.json({ error: 'Not a member of this trip' }, { status: 403 });
  }

  const { data: trip, error: tErr } = await supabase
    .from('trips')
    .select('*')
    .eq('id', id)
    .single();

  if (tErr || !trip) {
    return NextResponse.json({ error: tErr?.message || 'Trip not found' }, { status: 404 });
  }

  const { data: members, error: mErr } = await supabase
    .from('trip_members')
    .select('id, user_id, name, color, avatar_url')
    .eq('trip_id', id);

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  // Backfill: if current user's member row has no avatar but auth metadata does, sync it
  const userAvatar = user.user_metadata?.avatar_url;
  if (userAvatar) {
    const myMember = members?.find((m: any) => m.user_id === user.id && !m.avatar_url);
    if (myMember) {
      await supabase
        .from('trip_members')
        .update({ avatar_url: userAvatar })
        .eq('id', myMember.id);
      myMember.avatar_url = userAvatar;
    }
  }

  // Keep user_id in response so client can identify current user's member entry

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
    payers: payersByExpense[e.id] || [],
    split: splitsByExpense[e.id] || [],
  }));

  return NextResponse.json({ trip, members, expenses });
}
