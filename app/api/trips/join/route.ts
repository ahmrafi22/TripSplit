import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';
import { readBody } from '@/backend/lib/http';
import { memberRow } from '@/backend/lib/members';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { code } = await readBody(request);
  if (!code || typeof code !== 'string') {
    return NextResponse.json({ error: 'Trip code is required' }, { status: 400 });
  }

  const normalizedCode = code.toUpperCase().trim();
  if (normalizedCode.length !== 4) {
    return NextResponse.json({ error: 'Code must be 4 characters' }, { status: 400 });
  }

  const { data: trip, error: tErr } = await supabase
    .from('trips')
    .select('id, name, code')
    .eq('code', normalizedCode)
    .maybeSingle();

  if (tErr) {
    return NextResponse.json({ error: tErr.message }, { status: 500 });
  }

  if (!trip) {
    return NextResponse.json({ error: 'No trip found with that code' }, { status: 404 });
  }

  const { data: existing } = await supabase
    .from('trip_members')
    .select('id')
    .eq('trip_id', trip.id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (existing) {
    return NextResponse.json({ trip, message: 'Already a member' });
  }

  const { error: mErr } = await supabase
    .from('trip_members')
    .insert(memberRow(trip.id, user));

  // Unique violation: a double submit already added this user
  if (mErr?.code === '23505') {
    return NextResponse.json({ trip, message: 'Already a member' });
  }

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  return NextResponse.json({ trip });
}
