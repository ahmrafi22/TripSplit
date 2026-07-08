import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';

const AV_COLORS = [
  '#FF6B4A', '#4C9AFF', '#9B7EDE', '#22B8A6',
  '#E8B84B', '#E8546F', '#5AA8FF', '#FF8A5B',
];

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { code } = await request.json();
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

  const colorIdx = Math.abs(
    user.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0)
  ) % AV_COLORS.length;

  const { error: mErr } = await supabase
    .from('trip_members')
    .insert({
      trip_id: trip.id,
      user_id: user.id,
      name: user.user_metadata?.name || user.email?.split('@')[0] || 'Unknown',
      color: AV_COLORS[colorIdx],
      avatar_url: user.user_metadata?.avatar_url || null,
    });

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  return NextResponse.json({ trip });
}
