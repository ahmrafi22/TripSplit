import { createClient } from '@/backend/lib/supabase/server';
import { readBody } from '@/backend/lib/http';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const { avatar_url } = await readBody(request);

  if (avatar_url !== null && typeof avatar_url !== 'string') {
    return NextResponse.json({ error: 'avatar_url is required' }, { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.updateUser({
    data: { avatar_url },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // Sync avatar_url to all trip_members rows for this user
  const { error: syncError } = await supabase
    .from('trip_members')
    .update({ avatar_url })
    .eq('user_id', data.user.id);

  if (syncError) {
    return NextResponse.json({ error: syncError.message }, { status: 500 });
  }

  return NextResponse.json({ user: data.user });
}
