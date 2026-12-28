import { createClient } from '@/backend/lib/supabase/server';
import { readBody } from '@/backend/lib/http';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  const { name, email, password } = await readBody(request);

  if (
    typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string' ||
    !name.trim() || !email || !password
  ) {
    return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 });
  }

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name: name.trim() },
    },
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  // No session means the project requires the email to be confirmed first
  return NextResponse.json({ user: data.user, needsConfirmation: !data.session });
}
