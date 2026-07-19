'use client';

import { PiSquareSplitHorizontalFill } from 'react-icons/pi';
import { FiArrowRight } from 'react-icons/fi';

export default function LandingPage({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <div className="lp-root">
      <div
        className="absolute inset-0 z-0"
        style={{
          background: "radial-gradient(125% 125% at 50% 10%, #f4efe5 22%, #0B2725 70%)",
        }}
      />

      <div className="lp-body">
        <div className="lp-brand-mark">
          <PiSquareSplitHorizontalFill size={28} color="#fff" />
        </div>

        <h1 className="lp-headline">
          Split expenses,<br />
          <span className="lp-highlight">not friendships.</span>
        </h1>

        <p className="lp-description">
          Track group trip spending, settle debts instantly, and keep every
          memory&mdash;not the math. All in one place, free for everyone.
        </p>

        <button className="lp-cta" onClick={onGetStarted}>
          <span>Start Splitting</span>
          <FiArrowRight size={20} />
        </button>

        <p className="lp-footnote"> Join now &middot; Free to use</p>
      </div>
    </div>
  );
}
