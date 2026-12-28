'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Expense } from '@/lib/types';
import { logout, uploadAvatar } from '@/lib/account';

interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
}

interface ProfilePageProps {
  expenses: Expense[];
  user: User;
  onAvatarChange: (url: string) => void;
}

export default function ProfilePage({ expenses, user, onAvatarChange }: ProfilePageProps) {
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
    if (await logout()) router.push('/join');
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be picked again after a failure
    if (!file) return;

    setUploading(true);
    try {
      onAvatarChange(await uploadAvatar(user.id, file));
    } catch (err) {
      alert('Upload failed: ' + (err instanceof Error ? err.message : 'please try again.'));
    } finally {
      setUploading(false);
    }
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
