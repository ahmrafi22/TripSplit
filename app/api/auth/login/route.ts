import { createClient } from '@/backend/lib/supabase/server';
import { readBody } from '@/backend/lib/http';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const { email, password } = await readBody(request);

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ user: data.user });
}
