'use client';

import { PiSquareSplitHorizontalFill } from 'react-icons/pi';
import { FiArrowRight, FiUsers, FiDollarSign, FiPieChart } from 'react-icons/fi';

export default function LandingPage({ onGetStarted }: { onGetStarted: () => void }) {
  return (
    <div className="lp-root">
      {/* ─── Nav ─── */}
      <nav className="lp-nav">
        <div className="lp-nav-inner">
          <div className="lp-brand">
            <div className="lp-brand-mark">
              <PiSquareSplitHorizontalFill size={18} color="#fff" />
            </div>
            <span className="lp-brand-name">TripSplit</span>
          </div>
          <button className="lp-cta-sm" onClick={onGetStarted}>
            Get Started
            <FiArrowRight size={16} />
          </button>
        </div>
      </nav>

      {/* ─── Hero ─── */}
      <section className="lp-hero">
        <div className="lp-hero-bg" />
        <div className="lp-hero-content">
          <div className="lp-hero-mark">
            <PiSquareSplitHorizontalFill size={36} color="#fff" />
          </div>
          <h1 className="lp-hero-title">
            Split expenses,<br />
            <span className="lp-hero-highlight">not friendships.</span>
          </h1>
          <p className="lp-hero-sub">
            Track group trip spending, settle debts instantly, and keep every
            memory&mdash;not the math.
          </p>
          <button className="lp-hero-cta" onClick={onGetStarted}>
            Start Splitting
            <FiArrowRight size={20} />
          </button>
          <p className="lp-hero-footnote">No credit card &middot; Free to use</p>
        </div>
      </section>

      {/* ─── Features ─── */}
      <section className="lp-features">
        <div className="lp-features-inner">
          <div className="lp-feature-card">
            <div className="lp-feature-icon" style={{ background: '#FFEDE3', color: '#FF6B4A' }}>
              <FiUsers size={22} />
            </div>
            <h3 className="lp-feature-title">Track Together</h3>
            <p className="lp-feature-desc">
              Everyone sees the same expenses. No more &ldquo;wait, I paid for that&rdquo;
              arguments.
            </p>
          </div>
          <div className="lp-feature-card">
            <div className="lp-feature-icon" style={{ background: '#DEFAF4', color: '#1FA99A' }}>
              <FiDollarSign size={22} />
            </div>
            <h3 className="lp-feature-title">Instant Settlements</h3>
            <p className="lp-feature-desc">
              Know exactly who owes what. One tap and the math is done for everyone.
            </p>
          </div>
          <div className="lp-feature-card">
            <div className="lp-feature-icon" style={{ background: '#E8F1FF', color: '#4C9AFF' }}>
              <FiPieChart size={22} />
            </div>
            <h3 className="lp-feature-title">Smart Breakdowns</h3>
            <p className="lp-feature-desc">
              See where the money went&mdash;by category, by person, or by day.
            </p>
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className="lp-footer">
        <p>&copy; {new Date().getFullYear()} TripSplit. Free for everyone.</p>
      </footer>
    </div>
  );
}
