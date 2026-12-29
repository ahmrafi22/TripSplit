'use client';

import { memo, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { FiCamera, FiChevronRight, FiLoader } from 'react-icons/fi';
import { Expense, Member } from '@/lib/types';
import { logout } from '@/lib/account';
import { avatarColor, balances, initials, money } from '@/lib/helpers';
import { usePhoto } from '@/lib/usePhoto';

interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
}

interface ProfilePageProps {
  expenses: Expense[];
  members?: Member[];
  user: User;
  onAvatarChange: (url: string) => void;
}

function ProfilePage({ expenses, members, user, onAvatarChange }: ProfilePageProps) {
  const router = useRouter();
  const photo = usePhoto(user.id, onAvatarChange);

  const me = members?.find((m) => m.user_id === user.id);
  const mine = useMemo(
    () => me && balances(members!, expenses).find((b) => b.id === me.id),
    [me, members, expenses]
  );

  const lastUpdate = useMemo(
    () => (expenses.length > 0 ? new Date(Math.max(...expenses.map((e) => e.ts))) : null),
    [expenses]
  );

  const handleLogout = async () => {
    if (await logout()) router.push('/join');
  };

  return (
    <div className="profile-page">
      <div className="profile-header">
        <div className="profile-avatar-wrap">
          <div className="profile-avatar-big" style={{ background: me?.color ?? avatarColor(user.id) }}>
            {user.avatar_url
              ? <img src={user.avatar_url} alt="Profile" className="profile-avatar-img" />
              : <span>{user.name ? initials(user.name) : '??'}</span>}
          </div>
          <button
            className="profile-camera"
            onClick={photo.choose}
            disabled={photo.uploading}
            aria-label={user.avatar_url ? 'Change photo' : 'Upload photo'}
          >
            {photo.uploading ? <FiLoader size={16} className="spin" /> : <FiCamera size={16} />}
          </button>
        </div>
        <h2 className="profile-name">{user.name || 'User'}</h2>
        <p className="profile-email">{user.email}</p>
      </div>

      {mine && (
        <dl className="profile-stats" aria-label="You on this trip">
          <div><dt>You paid</dt><dd>{money(mine.paid)}</dd></div>
          <div><dt>Your share</dt><dd>{money(mine.share)}</dd></div>
          <div>
            <dt>{mine.balance > 0.5 ? 'You get back' : mine.balance < -0.5 ? 'You owe' : 'Balance'}</dt>
            <dd className={mine.balance > 0.5 ? 'pos' : mine.balance < -0.5 ? 'neg' : ''}>
              {money(Math.abs(mine.balance))}
            </dd>
          </div>
        </dl>
      )}

      <input {...photo.inputProps} />

      <div className="group">
        <button className="group-row" onClick={photo.choose} disabled={photo.uploading}>
          <span className="group-icon" style={{ background: 'var(--transport-c)' }}><FiCamera size={16} /></span>
          {photo.uploading ? 'Uploading…' : user.avatar_url ? 'Change Photo' : 'Upload Photo'}
          <FiChevronRight size={18} className="group-chevron" />
        </button>
      </div>
      <div className="group">
        <button className="group-row group-row--danger" onClick={handleLogout}>Log Out</button>
      </div>

      {lastUpdate && (
        <div className="profile-last-update">
          Last updated{' '}
          {lastUpdate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          {' at '}
          {lastUpdate.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
        </div>
      )}
    </div>
  );
}

export default memo(ProfilePage);
