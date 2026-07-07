'use client';

import { Page } from '@/lib/types';
import { FiHome, FiDollarSign } from 'react-icons/fi';

interface TabBarProps {
  active: Page;
  onChange: (page: Page) => void;
}

export default function TabBar({ active, onChange }: TabBarProps) {
  return (
    <div className="tabbar">
      <button
        className={`tab ${active === 'dashboard' ? 'active' : ''}`}
        onClick={() => onChange('dashboard')}
      >
        <FiHome size={20} />
        <span>Trip</span>
      </button>
      <button
        className={`tab ${active === 'settle' ? 'active' : ''}`}
        onClick={() => onChange('settle')}
      >
        <FiDollarSign size={20} />
        <span>Settle Up</span>
      </button>
    </div>
  );
}
