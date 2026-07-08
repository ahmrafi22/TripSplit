'use client';

import { useMemo } from 'react';
import { PiSquareSplitHorizontalFill } from 'react-icons/pi';

interface TopBarProps {
  lastUpdate?: number;
}

export default function TopBar({ lastUpdate }: TopBarProps) {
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
        <div className="brand-mark">
          <PiSquareSplitHorizontalFill size={17} color="#fff" />
        </div>
        <div className="brand-name">TripSplit</div>
      </div>
      {formatted && <div className="topbar-update">Updated {formatted}</div>}
    </div>
  );
}
