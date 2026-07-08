import { createClient } from '@/backend/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const { avatar_url } = await request.json();

  const supabase = await createClient();

  const { data, error } = await supabase.auth.updateUser({
    data: { avatar_url: avatar_url ?? null },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Sync avatar_url to all trip_members rows for this user
  if (data.user) {
    await supabase
      .from('trip_members')
      .update({ avatar_url: avatar_url ?? null })
      .eq('user_id', data.user.id);
  }

  return NextResponse.json({ user: data.user });
}
