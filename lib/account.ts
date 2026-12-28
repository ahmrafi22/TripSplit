'use client';

import { createClient } from '@/backend/lib/supabase/client';
import { ask } from './dialog';
import { forgetAccount, getState } from './offline/store';

const PHOTO_SIZE = 512;

/** Scales a photo down to what the app shows. Phone photos are megabytes, and every member keeps a copy. */
async function shrinkPhoto(file: File): Promise<Blob> {
  if (file.type === 'image/gif') return file; // would lose its animation
  try {
    const image = await createImageBitmap(file);
    const scale = Math.min(1, PHOTO_SIZE / Math.min(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * scale);
    canvas.height = Math.round(image.height * scale);
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#fff'; // JPEG has no transparency
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    const small = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    return small && small.size < file.size ? small : file;
  } catch {
    return file; // a format this browser can't read
  }
}

/** Uploads a profile photo, saves it to the account and returns its public URL. Throws on failure. */
export async function uploadAvatar(userId: string, file: File): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Please choose an image file.');
  if (getState().offline) throw new Error('Changing your photo needs internet.');

  const supabase = createClient();
  const photo = await shrinkPhoto(file);
  const ext = photo === file ? file.name.split('.').pop() ?? 'png' : 'jpg';
  const path = `${userId}/${Date.now()}.${ext}`;

  const { error } = await supabase.storage
    .from('avatars')
    .upload(path, photo, { upsert: true, contentType: photo.type });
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
    const sure = await ask({
      title: 'Log out and lose changes?',
      text: `${what} synced yet and will be lost if you log out now.`,
      confirm: 'Log out',
    });
    if (!sure) return false;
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
