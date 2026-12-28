import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';
import { fetchExpenses } from '@/backend/lib/expenses';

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

  // RLS only lets the creator delete a trip; anyone else matches zero rows without an error
  const { data: deleted, error: dErr } = await supabase
    .from('trips')
    .delete()
    .eq('id', id)
    .eq('created_by', user.id)
    .select('id');

  if (dErr) {
    return NextResponse.json({ error: dErr.message }, { status: 500 });
  }

  if (deleted.length === 0) {
    return NextResponse.json({ error: 'Only the trip creator can delete it' }, { status: 403 });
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

  const { data: membership, error: msErr } = await supabase
    .from('trip_members')
    .select('id')
    .eq('trip_id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  // Devices drop their saved copy of a trip on 403 and 404, so only answer that when it is certain
  if (msErr) {
    return NextResponse.json({ error: msErr.message }, { status: 500 });
  }

  if (!membership) {
    return NextResponse.json({ error: 'Not a member of this trip' }, { status: 403 });
  }

  const { data: trip, error: tErr } = await supabase
    .from('trips')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (tErr) {
    return NextResponse.json({ error: tErr.message }, { status: 500 });
  }

  if (!trip) {
    return NextResponse.json({ error: 'Trip not found' }, { status: 404 });
  }

  const { data: members, error: mErr } = await supabase
    .from('trip_members')
    .select('id, user_id, name, color, avatar_url')
    .eq('trip_id', id)
    .order('joined_at', { ascending: true });

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  // Backfill: if current user's member row has no avatar but auth metadata does, sync it
  const userAvatar = user.user_metadata?.avatar_url;
  if (userAvatar) {
    const myMember = members?.find((m) => m.user_id === user.id && !m.avatar_url);
    if (myMember) {
      await supabase
        .from('trip_members')
        .update({ avatar_url: userAvatar })
        .eq('id', myMember.id);
      myMember.avatar_url = userAvatar;
    }
  }

  // Keep user_id in response so client can identify current user's member entry

  const { expenses, error: eErr } = await fetchExpenses(supabase, id);

  if (eErr) {
    return NextResponse.json({ error: eErr.message }, { status: 500 });
  }

  return NextResponse.json({ trip, members, expenses });
}
