'use client';

import { useMemo } from 'react';
import { FiArrowLeft } from 'react-icons/fi';
import { initials } from '@/lib/helpers';
import Logo from './Logo';

interface TopBarProps {
  lastUpdate?: number;
  avatarUrl?: string | null;
  userName?: string;
  onBack?: () => void;
}

export default function TopBar({ lastUpdate, avatarUrl, userName, onBack }: TopBarProps) {
  const formatted = useMemo(() => {
    if (!lastUpdate) return null;
    const d = new Date(lastUpdate);
    const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    return `${date} ${time}`;
  }, [lastUpdate]);

  return (
    <div className="topbar">
      <div className="brand">
        {onBack && (
          <button className="icon-btn" onClick={onBack} aria-label="Back to your trips" title="Back to your trips">
            <FiArrowLeft size={18} />
          </button>
        )}
        <Logo className="brand-mark" />
        <div className="brand-name">TripSplit</div>
      </div>
      <div className="topbar-right">
        {formatted && <div className="topbar-update">Updated {formatted}</div>}
        {avatarUrl ? (
          <img src={avatarUrl} alt="You" className="topbar-avatar-img" />
        ) : userName ? (
          <div className="topbar-avatar">{initials(userName)}</div>
        ) : null}
      </div>
    </div>
  );
}
