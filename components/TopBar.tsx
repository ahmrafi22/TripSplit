'use client';

import type { ReactNode } from 'react';
import { FiArrowLeft } from 'react-icons/fi';
import { initials, relTime } from '@/lib/helpers';
import { useMinute } from '@/lib/useMinute';
import Logo from './Logo';

interface TopBarProps {
  lastUpdate?: number;
  avatarUrl?: string | null;
  userName?: string;
  /** Background of the initials when there is no photo */
  color?: string;
  onBack?: () => void;
  /** Extra buttons at the end */
  children?: ReactNode;
}

export default function TopBar({ lastUpdate, avatarUrl, userName, color, onBack, children }: TopBarProps) {
  useMinute();

  return (
    <header className="topbar">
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
        {lastUpdate !== undefined && (
          <div className="topbar-update" title={new Date(lastUpdate).toLocaleString('en-US')}>
            Updated {relTime(lastUpdate).toLowerCase()}
          </div>
        )}
        {avatarUrl ? (
          <img src={avatarUrl} alt="You" width={32} height={32} className="topbar-avatar-img" />
        ) : userName ? (
          <div className="topbar-avatar" style={{ background: color }} title={userName}>{initials(userName)}</div>
        ) : null}
        {children}
      </div>
    </header>
  );
}
