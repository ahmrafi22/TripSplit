'use client';

import { PiSquareSplitHorizontalFill } from 'react-icons/pi';

export default function LandingPage({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <div className="landing">
      <div className="landing-hero">
        <div className="landing-mark">
          <PiSquareSplitHorizontalFill size={30} color="#fff" />
        </div>

        <h1 className="brand-name landing-title">TripSplit</h1>
        <p className="landing-tagline">
          Split expenses,<br />not friendships.
        </p>

        <div className="landing-features">
          <div className="landing-feat">
            <div className="landing-feat-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <span>Track group expenses</span>
          </div>
          <div className="landing-feat">
            <div className="landing-feat-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <span>Instant settlements</span>
          </div>
          <div className="landing-feat">
            <div className="landing-feat-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </div>
            <span>Category breakdowns</span>
          </div>
        </div>
      </div>

      <div className="landing-actions">
        <button className="landing-cta" onClick={onGetStarted}>
          Get Started
        </button>
        <p className="landing-footnote">Free to use</p>
      </div>
    </div>
  );
}
