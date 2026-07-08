import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/backend/lib/supabase/server';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function generateCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

const AV_COLORS = [
  '#FF6B4A', '#4C9AFF', '#9B7EDE', '#22B8A6',
  '#E8B84B', '#E8546F', '#5AA8FF', '#FF8A5B',
];

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: memberships, error: mErr } = await supabase
    .from('trip_members')
    .select('trip_id, trips!inner(id, name, code, created_at, created_by)')
    .eq('user_id', user.id)
    .order('joined_at', { ascending: false });

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  const trips = await Promise.all(
    (memberships || []).map(async (m: any) => {
      const trip = m.trips;
      const { count } = await supabase
        .from('trip_members')
        .select('*', { count: 'exact', head: true })
        .eq('trip_id', trip.id);
      return { ...trip, member_count: count || 0 };
    })
  );

  return NextResponse.json({ trips });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { name } = await request.json();
  if (!name || !name.trim()) {
    return NextResponse.json({ error: 'Trip name is required' }, { status: 400 });
  }

  let trip;
  let tErr;
  for (let attempts = 0; attempts < 10; attempts++) {
    const code = generateCode();
    const result = await supabase
      .from('trips')
      .insert({ name: name.trim(), code, created_by: user.id })
      .select()
      .single();
    trip = result.data;
    tErr = result.error;
    if (!tErr) break;
    if (tErr.code === '23505') continue;
    return NextResponse.json({ error: tErr.message }, { status: 500 });
  }

  if (tErr || !trip) {
    return NextResponse.json({ error: 'Failed to create trip — try again' }, { status: 500 });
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
    await supabase.from('trips').delete().eq('id', trip.id);
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  return NextResponse.json({ trip: { ...trip, member_count: 1 } });
}
