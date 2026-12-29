import { NextRequest, NextResponse } from 'next/server';
import { randomInt } from 'crypto';
import type { PostgrestError } from '@supabase/supabase-js';
import { createClient } from '@/backend/lib/supabase/server';
import { readBody } from '@/backend/lib/http';
import { memberRow } from '@/backend/lib/members';
import { isTripType } from '@/lib/tripTypes';
import { TripRow, TripType } from '@/lib/types';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

function generateCode(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CHARS[randomInt(CHARS.length)];
  }
  return code;
}

/** The type column comes from migration 010, which may not have been run yet. */
const missingColumn = (error: PostgrestError) => error.code === 'PGRST204' || error.code === '42703';

interface MembershipRow {
  trip_id: string;
  trips: Omit<TripRow, 'member_count'>;
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data: memberships, error: mErr } = await supabase
    .from('trip_members')
    .select('trip_id, trips!inner(*)')
    .eq('user_id', user.id)
    .order('joined_at', { ascending: false });

  if (mErr) {
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  const trips = await Promise.all(
    ((memberships || []) as unknown as MembershipRow[]).map(async (m) => {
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

  const { name, type } = await readBody(request);
  if (typeof name !== 'string' || !name.trim()) {
    return NextResponse.json({ error: 'Trip name is required' }, { status: 400 });
  }
  if (type != null && !isTripType(type)) {
    return NextResponse.json({ error: 'Invalid trip type' }, { status: 400 });
  }

  let details: { name: string; type?: TripType } = { name: name.trim(), ...(type && { type }) };
  let trip;
  let tErr;
  for (let attempts = 0; attempts < 10; attempts++) {
    const code = generateCode();
    const result = await supabase
      .from('trips')
      .insert({ ...details, code, created_by: user.id })
      .select()
      .single();
    trip = result.data;
    tErr = result.error;
    if (!tErr) break;
    if (tErr.code === '23505') continue;
    if (details.type && missingColumn(tErr)) {
      console.warn('Trip types are not saved until supabase/migrations/010_trip_type.sql has been run');
      details = { name: details.name };
      continue;
    }
    return NextResponse.json({ error: tErr.message }, { status: 500 });
  }

  if (tErr || !trip) {
    return NextResponse.json({ error: 'Failed to create trip — try again' }, { status: 500 });
  }

  const { error: mErr } = await supabase
    .from('trip_members')
    .insert(memberRow(trip.id, user));

  if (mErr) {
    await supabase.from('trips').delete().eq('id', trip.id);
    return NextResponse.json({ error: mErr.message }, { status: 500 });
  }

  return NextResponse.json({ trip: { ...trip, member_count: 1 } });
}
