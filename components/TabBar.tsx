'use client';

import type { CSSProperties, ReactNode } from 'react';
import { FiArrowLeft, FiPieChart, FiRepeat, FiUser } from 'react-icons/fi';
import { BiTrip } from 'react-icons/bi';
import { Page } from '@/lib/types';

interface TabBarProps {
  active: Page;
  onChange: (page: Page) => void;
  onBack?: () => void;
  tabCount?: 2 | 3;
}

interface Tab {
  page: Page;
  icon: ReactNode;
  label: string;
}

const threeTabs: Tab[] = [
  { page: 'dashboard', icon: <BiTrip size={21} />, label: 'Trip' },
  { page: 'settle', icon: <FiRepeat size={20} />, label: 'Settle' },
  { page: 'profile', icon: <FiUser size={20} />, label: 'Profile' },
];

const twoTabs: Tab[] = [
  { page: 'dashboard', icon: <BiTrip size={21} />, label: 'Trip' },
  { page: 'settle', icon: <FiPieChart size={20} />, label: 'Overview' },
];

/** Floats above the content. Leaving the trip is not a tab, so its button stands apart. */
export default function TabBar({ active, onChange, onBack, tabCount = 3 }: TabBarProps) {
  const tabs = tabCount === 2 ? twoTabs : threeTabs;
  const position = { '--tabs': tabs.length, '--active': tabs.findIndex((t) => t.page === active) };

  return (
    <nav className="tabbar" aria-label="Trip">
      {onBack && (
        <button className="tab-back" onClick={onBack} aria-label="Back to your trips" title="Back to your trips">
          <FiArrowLeft size={21} />
        </button>
      )}
      <div className="tab-dock" style={position as CSSProperties}>
        {tabs.map((t) => (
          <button
            key={t.page}
            className={`tab ${active === t.page ? 'active' : ''}`}
            onClick={() => onChange(t.page)}
            aria-current={active === t.page ? 'page' : undefined}
          >
            <span className="tab-icon">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
