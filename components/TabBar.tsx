'use client';

import { Page } from '@/lib/types';
import { FiDollarSign, FiUser, FiArrowLeft } from 'react-icons/fi';
import { BiTrip } from 'react-icons/bi';

interface TabBarProps {
  active: Page;
  onChange: (page: Page) => void;
  onBack?: () => void;
}

const tabs: { page: Page; icon: React.ReactNode; label: string }[] = [
  { page: 'dashboard', icon: <BiTrip size={20} />, label: 'Trip' },
  { page: 'settle', icon: <FiDollarSign size={20} />, label: 'Settle' },
  { page: 'profile', icon: <FiUser size={20} />, label: 'Profile' },
];

export default function TabBar({ active, onChange, onBack }: TabBarProps) {
  return (
    <nav className="tabbar">
      {onBack && (
        <button className="tab tab-back" onClick={onBack}>
          <span className="tab-icon"><FiArrowLeft size={20} /></span>
          <span className="tab-label">Back</span>
        </button>
      )}
      {tabs.map((t) => (
        <button
          key={t.page}
          className={`tab ${active === t.page ? 'active' : ''}`}
          onClick={() => onChange(t.page)}
        >
          <span className="tab-icon">{t.icon}</span>
          <span className="tab-label">{t.label}</span>
        </button>
      ))}
    </nav>
  );
}
