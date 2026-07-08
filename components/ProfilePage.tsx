'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Member, Expense } from '@/lib/types';
import { createClient } from '@/backend/lib/supabase/client';

interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
}

interface ProfilePageProps {
  members: Member[];
  expenses: Expense[];
  user: User;
  onAvatarChange: (url: string) => void;
}

export default function ProfilePage({ members, expenses, user, onAvatarChange }: ProfilePageProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const lastUpdate = useMemo(() => {
    if (expenses.length === 0) return null;
    const latest = Math.max(...expenses.map((e) => e.ts));
    return new Date(latest);
  }, [expenses]);

  const initials = useMemo(() => {
    if (!user.name) return '??';
    return user.name
      .split(' ')
      .map((w) => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }, [user.name]);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/join');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    const supabase = createClient();

    const ext = file.name.split('.').pop() ?? 'png';
    const path = `${user.id}/${Date.now()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true });

    if (uploadError) {
      alert('Upload failed: ' + uploadError.message);
      setUploading(false);
      return;
    }

    const { data: urlData } = supabase.storage
      .from('avatars')
      .getPublicUrl(path);

    const publicUrl = urlData.publicUrl;

    // Save to user metadata
    await fetch('/api/auth/update-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar_url: publicUrl }),
    });

    onAvatarChange(publicUrl);
    setUploading(false);
  };

  return (
    <div className="profile-page">
      {lastUpdate && (
        <div className="profile-last-update">
          Last updated{' '}
          {lastUpdate.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
          {' at '}
          {lastUpdate.toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
          })}
        </div>
      )}
      <div className="profile-header">
        <div className="profile-avatar-big">
          {user.avatar_url ? (
            <img src={user.avatar_url} alt="Profile" className="profile-avatar-img" />
          ) : (
            <span>{initials}</span>
          )}
        </div>
        <h2 className="profile-name">{user.name || 'User'}</h2>
        <p className="profile-email">{user.email}</p>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        hidden
        onChange={handleUpload}
      />

      <button
        className="profile-upload-btn"
        onClick={() => fileRef.current?.click()}
        disabled={uploading}
      >
        {uploading ? 'Uploading…' : user.avatar_url ? 'Change Photo' : 'Upload Photo'}
      </button>

      <button className="profile-logout" onClick={handleLogout}>
        Log Out
      </button>
    </div>
  );
}
