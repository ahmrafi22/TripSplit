'use client';

import type { CSSProperties, ReactNode } from 'react';
import { FiPieChart, FiPlus, FiRepeat, FiUser } from 'react-icons/fi';
import { BiTrip } from 'react-icons/bi';
import { Page } from '@/lib/types';

interface TabBarProps {
  active: Page;
  onChange: (page: Page) => void;
  onAdd?: () => void;
  tabCount?: 2 | 3;
}

interface Tab {
  page: Page;
  icon: ReactNode;
  label: string;
}

const threeTabs: Tab[] = [
  { page: 'dashboard', icon: <BiTrip size={23} />, label: 'Trip' },
  { page: 'settle', icon: <FiRepeat size={21} />, label: 'Settle' },
  { page: 'profile', icon: <FiUser size={22} />, label: 'Profile' },
];

const twoTabs: Tab[] = [
  { page: 'dashboard', icon: <BiTrip size={23} />, label: 'Trip' },
  { page: 'settle', icon: <FiPieChart size={21} />, label: 'Overview' },
];

/** Floats above the content, with adding an expense always one tap away beside it. */
export default function TabBar({ active, onChange, onAdd, tabCount = 3 }: TabBarProps) {
  const tabs = tabCount === 2 ? twoTabs : threeTabs;
  const position = { '--tabs': tabs.length, '--active': tabs.findIndex((t) => t.page === active) };

  return (
    <div className="tabbar">
      <nav className="tab-dock" aria-label="Trip" style={position as CSSProperties}>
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
      </nav>
      {onAdd && (
        <button className="tab-add" onClick={onAdd} aria-label="Add expense" title="Add expense">
          <FiPlus size={28} strokeWidth={2.4} />
        </button>
      )}
    </div>
  );
}
