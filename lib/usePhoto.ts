'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { uploadAvatar } from './account';
import { ask } from './dialog';

/** Everything a "change photo" button needs: props for a hidden file input and a way to open it. */
export function usePhoto(userId: string | undefined, onChange?: (url: string) => void) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again after a failure
    if (!file || !userId) return;

    setUploading(true);
    try {
      onChange?.(await uploadAvatar(userId, file));
    } catch (err) {
      void ask({
        title: 'Your photo was not changed',
        text: err instanceof Error ? err.message : 'Please try again.',
      });
    } finally {
      setUploading(false);
    }
  };

  return {
    uploading,
    choose: () => input.current?.click(),
    inputProps: { ref: input, type: 'file', accept: 'image/*', hidden: true, onChange: upload } as const,
  };
}
