'use client';

import Link from 'next/link';
import { MotionConfig } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';
import { promptInstall, useInstallMode } from '@/lib/install';
import Logo from './Logo';
import { demoMembers } from './landing/demoTrip';
import Bento from './landing/Bento';
import Hero from './landing/Hero';
import SettleStory from './landing/SettleStory';
import TryIt from './landing/TryIt';
import './landing/landing.css';

const QUESTIONS = [
  {
    q: 'Does TripSplit move any money?',
    a: 'No. It tells you who should pay whom, and how much. You settle up however you normally do, whether that is cash, a bank transfer or a mobile wallet.',
  },
  {
    q: 'How does it decide who pays whom?',
    a: `It compares what each person paid with their share of everything they joined in on. Then it matches the people who owe with the people who are owed, biggest amounts first. A group of ${demoMembers.length} never needs more than ${demoMembers.length - 1} payments.`,
  },
  {
    q: 'Does it work without internet?',
    a: 'Yes, once you have opened your trip online. Add and edit expenses with no signal, and they are sent to everyone when you are back online. You can also add TripSplit to your home screen, so it opens like an app.',
  },
  {
    q: 'Does everyone need an account?',
    a: 'Yes, a free one, so each person’s expenses stay theirs. Signing up takes a name, an email and a password.',
  },
  {
    q: 'What if I enter the wrong amount?',
    a: 'Open the expense, then edit or delete it, and the balances are worked out again. Only the person who added an expense can change it.',
  },
  {
    q: 'Which currency does it use?',
    a: 'Amounts are shown in taka (৳).',
  },
];

function Brand() {
  return (
    <span className="ld-brand">
      <Logo className="ld-brand-mark" />
      TripSplit
    </span>
  );
}

export default function LandingPage() {
  const canInstall = useInstallMode() === 'prompt';

  return (
    <MotionConfig reducedMotion="user">
      <div className="ld">
        <header className="ld-nav">
          <a href="#top" aria-label="TripSplit, back to top"><Brand /></a>
          <nav aria-label="Main">
            <a href="#settle">Settling up</a>
            <a href="#try">Try it</a>
            <a href="#features">Features</a>
            <a href="#questions">Questions</a>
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

          <section id="questions" className="ld-faq">
            <h2>Before you pack</h2>
            <div>
              {QUESTIONS.map(({ q, a }, i) => (
                <details key={q} name="questions" open={i === 0}>
                  <summary>{q}<FiPlus size={20} aria-hidden /></summary>
                  <p>{a}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="ld-end">
            <h2>Where to next?</h2>
            <p>Start a trip, share the code, and enjoy the rest of it.</p>
            <Link href="/join?mode=signup" className="ld-btn ld-btn-paper">Start a trip</Link>
            <div className="ld-end-sky" aria-hidden><div className="ld-sun" /><div className="ld-ground" /></div>
          </section>
        </main>

        <footer className="ld-foot">
          <Brand />
          <p>Free to use, in any browser.</p>
          <nav aria-label="Account">
            {canInstall && <button onClick={promptInstall}>Install the app</button>}
            <Link href="/join">Log in</Link>
            <Link href="/join?mode=signup">Sign up</Link>
          </nav>
        </footer>
      </div>
    </MotionConfig>
  );
}
