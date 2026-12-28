'use client';

import Link from 'next/link';
import { MotionConfig } from 'framer-motion';
import Logo from './Logo';
import Bento from './landing/Bento';
import Hero from './landing/Hero';
import SettleStory from './landing/SettleStory';
import TryIt from './landing/TryIt';
import './landing/landing.css';

function Brand() {
  return (
    <span className="ld-brand">
      <Logo className="ld-brand-mark" />
      TripSplit
    </span>
  );
}

export default function LandingPage() {
  return (
    <MotionConfig reducedMotion="user">
      <div className="ld">
        <header className="ld-nav">
          <a href="#top" aria-label="TripSplit, back to top"><Brand /></a>
          <nav aria-label="Main">
            <a href="#settle">Settling up</a>
            <a href="#try">Try it</a>
            <a href="#features">Features</a>
          </nav>
          <div className="ld-nav-end">
            <Link href="/join">Log in</Link>
            <Link href="/join?mode=signup" className="ld-btn ld-btn-small">Start a trip</Link>
          </div>
        </header>

        <main id="top">
          <Hero />
          <SettleStory />
          <TryIt />
          <Bento />
        </main>

        <footer className="ld-foot">
          <Brand />
          <p>Free to use, in any browser.</p>
          <nav aria-label="Account">
            <Link href="/join">Log in</Link>
            <Link href="/join?mode=signup">Sign up</Link>
          </nav>
        </footer>
      </div>
    </MotionConfig>
  );
}
