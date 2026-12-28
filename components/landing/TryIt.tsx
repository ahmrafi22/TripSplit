'use client';

import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { balances, computeSettlements, money } from '@/lib/helpers';
import { Expense } from '@/lib/types';
import Avatar from '../Avatar';
import { demoExpenses, demoMembers, memberById } from './demoTrip';
import PhoneApp from './PhoneApp';

export default function TryIt() {
  const [expenses, setExpenses] = useState<Expense[]>(demoExpenses);
  const [round, setRound] = useState(0);
  const settlements = computeSettlements(balances(demoMembers, expenses));

  return (
    <section id="try" className="ld-try">
      <div className="ld-try-copy">
        <h2>This is the real app. Go on, add something.</h2>
        <p>
          TripSplit&rsquo;s own screens, running on a sample trip. Press the plus button, add a cost, and watch who pays
          whom change. Nothing you enter here is saved.
        </p>

        <div className="ld-live">
          <p className="ld-live-head">
            Right now, {settlements.length === 0 ? 'everyone is even' : `${settlements.length} payment${settlements.length === 1 ? '' : 's'} would settle it`}
          </p>
          <ul aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              {settlements.map((s) => (
                <motion.li
                  key={s.from + s.to}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 380, damping: 34 }}
                >
                  <Avatar member={memberById(s.from)} size={30} />
                  <span>{memberById(s.from).name} pays {memberById(s.to).name}</span>
                  <motion.b
                    key={Math.round(s.amount)}
                    initial={{ color: '#FF8F6E', scale: 1.12 }}
                    animate={{ color: '#FBF8F2', scale: 1 }}
                    transition={{ duration: 0.7 }}
                  >
                    {money(s.amount)}
                  </motion.b>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          {expenses !== demoExpenses && (
            <button className="ld-reset" onClick={() => { setExpenses(demoExpenses); setRound((r) => r + 1); }}>
              Reset the trip
            </button>
          )}
        </div>
      </div>

      <div className="ld-phones" key={round}>
        <figure className="ld-phone-back">
          <PhoneApp expenses={expenses} onChange={setExpenses} initialPage="settle" owner="Rafi" />
          <figcaption>Rafi&rsquo;s phone</figcaption>
        </figure>
        <figure className="ld-phone-front">
          <PhoneApp expenses={expenses} onChange={setExpenses} owner="Aisha" />
          <figcaption>Aisha&rsquo;s phone</figcaption>
        </figure>
      </div>
    </section>
  );
}
