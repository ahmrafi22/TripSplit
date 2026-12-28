'use client';

import { useRouter } from 'next/navigation';
import { FiCamera, FiLoader, FiLogOut } from 'react-icons/fi';
import { logout } from '@/lib/account';
import { initials } from '@/lib/helpers';
import { usePhoto } from '@/lib/usePhoto';
import DashboardPage, { type DashboardPageProps } from './DashboardPage';
import { BalanceTable, CategoryBreakdown, SettlementPlan } from './Settlement';

interface DesktopTripViewProps extends DashboardPageProps {
  /** Shown above the settlement plan when it may be out of date */
  settleNotice?: string;
  user?: { id: string; email: string; name: string; avatar_url: string | null } | null;
  onAvatarChange?: (url: string) => void;
}

/** Everything at once: the activity on the left, the money side and the profile on the right. */
export default function DesktopTripView({ settleNotice, user, onAvatarChange, ...dashboard }: DesktopTripViewProps) {
  const { members, expenses, userId } = dashboard;
  const router = useRouter();
  const me = members.find((m) => m.user_id && m.user_id === user?.id);
  const photo = usePhoto(user?.id, onAvatarChange);

  const handleLogout = async () => {
    if (await logout()) router.push('/join');
  };

  return (
    <div className="desktop-content">
      <div className="col-main">
        <DashboardPage {...dashboard} />
      </div>

      <div className="col-side">
        <BalanceTable members={members} expenses={expenses} userId={userId} />
        <SettlementPlan members={members} expenses={expenses} userId={userId} notice={settleNotice} />
        <CategoryBreakdown expenses={expenses} />

        {user && (
          <div className="profile-section-card">
            <input {...photo.inputProps} />
            <div className="profile-card-row">
              <div className="profile-card-avatar" style={{ background: me?.color }}>
                {user.avatar_url
                  ? <img src={user.avatar_url} alt="" className="profile-card-img" />
                  : <span>{user.name ? initials(user.name) : '??'}</span>}
              </div>
              <div className="profile-card-info">
                <div className="profile-card-name">{user.name || 'User'}</div>
                <div className="profile-card-email">{user.email}</div>
              </div>
            </div>
            <div className="profile-card-actions">
              <button className="btn btn--quiet btn--small" onClick={photo.choose} disabled={photo.uploading}>
                {photo.uploading ? <FiLoader size={14} className="spin" /> : <FiCamera size={14} />}
                {photo.uploading ? 'Uploading…' : 'Edit photo'}
              </button>
              <button className="btn btn--danger btn--small" onClick={handleLogout}>
                <FiLogOut size={14} />
                Log out
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
