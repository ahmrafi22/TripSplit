'use client';

import { createClient } from '@/backend/lib/supabase/client';
import { forgetAccount, getState } from './offline/store';

/** Uploads a profile photo, saves it to the account and returns its public URL. Throws on failure. */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (getState().offline) throw new Error('changing your photo needs internet.');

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

/**
 * Signs out and removes the user's data from this device. Returns false when the
 * user decides to stay because some changes have not been sent yet.
 */
export async function logout(): Promise<boolean> {
  const { changes, offline } = getState();
  if (changes.length > 0) {
    const what = changes.length === 1 ? '1 change hasn’t' : `${changes.length} changes haven’t`;
    if (!confirm(`${what} synced yet and will be lost if you log out now. Log out anyway?`)) return false;
  }

  try {
    if (offline) throw new Error('offline');
    const { error } = await createClient().auth.signOut();
    if (error) throw error;
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // Without a connection Supabase keeps the session, so remove it from this device here
    clearSessionCookies();
  }
  await forgetAccount();
  return true;
}

function clearSessionCookies() {
  for (const cookie of document.cookie.split('; ')) {
    const name = cookie.split('=')[0];
    if (/^sb-.+-auth-token/.test(name)) document.cookie = `${name}=; Max-Age=0; Path=/`;
  }
}
