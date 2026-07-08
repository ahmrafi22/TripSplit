'use client';

import { PiSquareSplitHorizontalFill } from 'react-icons/pi';

export default function TopBar() {
  return (
    <div className="topbar">
      <div className="brand">
        <div className="brand-mark">
          <PiSquareSplitHorizontalFill size={17} color="#fff" />
        </div>
        <div className="brand-name">TripSplit</div>
      </div>
    </div>
  );
}
