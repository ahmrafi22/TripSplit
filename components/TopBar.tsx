'use client';

import { PiSquareSplitHorizontalFill } from 'react-icons/pi';
import { FiRefreshCw } from 'react-icons/fi';

interface TopBarProps {
  onReset: () => void;
}

export default function TopBar({ onReset }: TopBarProps) {
  return (
    <div className="topbar">
      <div className="brand">
        <div className="brand-mark">
          <PiSquareSplitHorizontalFill size={17} color="#fff" />
        </div>
        <div className="brand-name">TripSplit</div>
      </div>
      <div className="topbar-right">
        <button className="icon-btn" onClick={onReset} title="Reset demo data">
          <FiRefreshCw size={16} />
        </button>
      </div>
    </div>
  );
}
