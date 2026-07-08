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

  return NextResponse.json({ user: data.user });
}
