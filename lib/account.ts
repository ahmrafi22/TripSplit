'use client';

import { createClient } from '@/backend/lib/supabase/client';

/** Uploads a profile photo, saves it to the account and returns its public URL. Throws on failure. */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');

  const supabase = createClient();
  const ext = file.name.split('.').pop() ?? 'png';
  const path = `${userId}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, file, { upsert: true });
  if (error) throw error;

  const { publicUrl } = supabase.storage.from('avatars').getPublicUrl(path).data;

  const res = await fetch('/api/auth/update-user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ avatar_url: publicUrl }),
  });
  if (!res.ok) throw new Error('Could not save your photo.');

  return publicUrl;
}

/** Signs out in the browser and on the server. Never throws, so callers can always navigate away. */
export async function logout(): Promise<void> {
  try {
    await createClient().auth.signOut();
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Offline: the local session is already cleared
  }
}
