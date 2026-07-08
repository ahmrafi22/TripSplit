'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Member, Expense } from '@/lib/types';
import { createClient } from '@/backend/lib/supabase/client';

interface User {
  id: string;
  email: string;
  name: string;
}

interface ProfilePageProps {
  members: Member[];
  expenses: Expense[];
  user: User;
}

export default function ProfilePage({ members, expenses, user }: ProfilePageProps) {
  const router = useRouter();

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
          <span>{initials}</span>
        </div>
        <h2 className="profile-name">{user.name || 'User'}</h2>
        <p className="profile-email">{user.email}</p>
      </div>

      <button className="profile-logout" onClick={handleLogout}>
        Log Out
      </button>
    </div>
  );
}
