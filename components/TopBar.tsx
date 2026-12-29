'use client';

import type { ReactNode } from 'react';
import { FiArrowLeft, FiChevronLeft } from 'react-icons/fi';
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
  /** Shown in the middle once the large title of the page has scrolled away */
  title?: string;
  titleVisible?: boolean;
  /** Phones and tablets: "‹ Trips" in place of the logo */
  compact?: boolean;
  onAvatar?: () => void;
  /** Extra buttons at the end */
  children?: ReactNode;
}

export default function TopBar({
  lastUpdate, avatarUrl, userName, color, onBack, title, titleVisible = false, compact = false, onAvatar, children,
}: TopBarProps) {
  useMinute();

  const face = avatarUrl ? (
    <img src={avatarUrl} alt="You" width={34} height={34} className="topbar-avatar-img" />
  ) : userName ? (
    <span className="topbar-avatar" style={{ background: color }} title={userName}>{initials(userName)}</span>
  ) : null;

  return (
    <header className={`topbar${title ? ' topbar--titled' : ''}`}>
      {compact ? (
        <button className="nav-back" onClick={onBack}>
          <FiChevronLeft size={26} />
          Trips
        </button>
      ) : (
        <div className="brand">
          {onBack && (
            <button className="icon-btn" onClick={onBack} aria-label="Back to your trips" title="Back to your trips">
              <FiArrowLeft size={18} />
            </button>
          )}
          <Logo className="brand-mark" />
          <div className="brand-name">TripSplit</div>
        </div>
      )}
      {title && (
        <div className="topbar-title" data-visible={titleVisible || undefined} aria-hidden="true">{title}</div>
      )}
      <div className="topbar-right">
        {lastUpdate !== undefined && (
          <div className="topbar-update" title={new Date(lastUpdate).toLocaleString('en-US')}>
            Updated {relTime(lastUpdate).toLowerCase()}
          </div>
        )}
        {face && (onAvatar
          ? <button className="topbar-face" onClick={onAvatar} aria-label="Your profile">{face}</button>
          : face)}
        {children}
      </div>
    </header>
  );
}
