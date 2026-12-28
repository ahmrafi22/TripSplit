'use client';

import { useRef } from 'react';
import {
  cubicBezier, motion, MotionValue, useMotionTemplate, useMotionValue, useScroll, useSpring, useTransform,
} from 'framer-motion';
import { money } from '@/lib/helpers';
import { useBreakpoint } from '@/lib/useBreakpoint';
import { Balance, Expense, Settlement } from '@/lib/types';
import Avatar from '../Avatar';
import { demoBalances, demoExpenses, demoMembers, demoSettlements, memberById } from './demoTrip';
import Receipt from './Receipt';
import { useStill } from './useStill';

const ease = cubicBezier(0.5, 0, 0.15, 1);

type Spot = [x: number, y: number, rotate: number, scale: number];

// Where the receipts start, measured from the middle of the screen in --u and --v units
const WIDE: Spot[] = [
  [-39, 1, -9, 0.92], [-24, -5, 5, 1.08], [-8, 3, -4, 0.96], [8, -3, 7, 1.04], [23, 4, -6, 0.9], [38, -2, 8, 1.06],
  [-33, 28, 6, 1.1], [-17, 24, -8, 0.9], [-1, 31, 4, 1.12], [15, 25, -5, 0.94], [30, 32, 9, 1.02], [43, 25, -7, 0.86],
];
const NARROW: Spot[] = [
  [-31, -9, -9, 0.95], [1, -11, 5, 1.05], [32, -8, 8, 0.92], [-26, 6, 6, 1.04], [9, 5, -7, 0.94], [35, 9, 4, 1.02],
  [-34, 21, -5, 0.96], [-3, 20, 8, 1.08], [27, 24, -8, 0.95], [-25, 36, 7, 1.04], [8, 35, -4, 0.98], [36, 38, 6, 0.9],
];

function FlyingReceipt({ expense, index, spot, pileX, order, progress }: {
  expense: Expense; index: number; spot: Spot; pileX: number; order: number; progress: MotionValue<number>;
}) {
  const start = 0.13 + index * 0.012;
  const flight = [start, start + 0.2];
  const x = useTransform(progress, flight, [spot[0], pileX], { ease });
  const y = useTransform(progress, flight, [spot[1], 7 + order * 1.1], { ease });
  const rotate = useTransform(progress, flight, [spot[2], (order - 1) * 4], { ease });
  const scale = useTransform(progress, [...flight, 0.46, 0.54], [spot[3], 0.8, 0.8, 0.45], { ease });
  const opacity = useTransform(progress, [0.48, 0.54], [1, 0]);
  const transform = useMotionTemplate`translate(-50%, -50%) translate(calc(var(--u) * ${x}), calc(var(--v) * ${y})) rotate(${rotate}deg) scale(${scale})`;

  return (
    <motion.div className="ld-story-receipt" style={{ transform, opacity, zIndex: Math.round(spot[3] * 10) }}>
      <Receipt expense={expense} />
    </motion.div>
  );
}

function BalanceColumn({ balance, index, progress }: { balance: Balance; index: number; progress: MotionValue<number> }) {
  const from = 0.45 + index * 0.012;
  const opacity = useTransform(progress, [from, from + 0.07], [0, 1]);
  const scale = useTransform(progress, [from, from + 0.09], [0.7, 1], { ease });
  const owed = balance.balance > 0;

  return (
    <motion.div className="ld-person" style={{ opacity, scale }}>
      <Avatar member={memberById(balance.id)} size={64} />
      <b>{balance.name}</b>
      <span>paid {money(balance.paid)}</span>
      <strong className={owed ? 'is-owed' : 'is-owing'}>
        {owed ? 'gets' : 'owes'} {money(Math.abs(balance.balance))}
      </strong>
    </motion.div>
  );
}

function Payment({ payment, index, progress }: { payment: Settlement; index: number; progress: MotionValue<number> }) {
  const from = 0.7 + index * 0.045;
  const opacity = useTransform(progress, [from, from + 0.06], [0, 1]);
  const y = useTransform(progress, [from, from + 0.13], [160, 0], { ease });
  const rotateX = useTransform(progress, [from, from + 0.13], [-55, 0], { ease });

  return (
    <motion.div className="ld-pay" style={{ opacity, y, rotateX }}>
      <Avatar member={memberById(payment.from)} size={36} />
      <span><b>{memberById(payment.from).name}</b> pays <b>{memberById(payment.to).name}</b></span>
      <strong>{money(payment.amount)}</strong>
    </motion.div>
  );
}

export default function SettleStory() {
  const ref = useRef<HTMLElement>(null);
  const still = useStill();
  const narrow = useBreakpoint() === 'mobile';
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 160, damping: 32, mass: 0.35 });
  const finished = useMotionValue(1);
  const progress = still ? finished : smooth;

  const first = useTransform(progress, [0.27, 0.33], [1, 0]);
  const second = useTransform(progress, [0.33, 0.39, 0.64, 0.69], [0, 1, 1, 0]);
  const third = useTransform(progress, [0.69, 0.75], [0, 1]);
  const firstY = useTransform(progress, [0.27, 0.33], [0, -40]);
  const secondY = useTransform(progress, [0.33, 0.39, 0.64, 0.69], [40, 0, 0, -40]);
  const thirdY = useTransform(progress, [0.69, 0.75], [40, 0]);
  const peopleY = useTransform(progress, [0.64, 0.76], ['0vh', '-9vh'], { ease });
  const peopleScale = useTransform(progress, [0.64, 0.76], [1, 0.86], { ease });

  const spots = narrow ? NARROW : WIDE;
  const columns = narrow ? [-34.5, -11.5, 11.5, 34.5] : [-30, -10, 10, 30];
  const piled: Record<string, number> = {};

  return (
    <section ref={ref} id="settle" className={`ld-story${still ? ' ld-story-still' : ''}`}>
      <h2 className="ld-sr">
        {demoExpenses.length} expenses between {demoMembers.length} friends come down to {demoSettlements.length} payments
      </h2>
      <ul className="ld-sr">
        {demoSettlements.map((s) => (
          <li key={s.from + s.to}>{memberById(s.from).name} pays {memberById(s.to).name} {money(s.amount)}</li>
        ))}
      </ul>

      <div className="ld-story-pin" aria-hidden>
        <div className="ld-story-titles">
          <motion.div style={{ opacity: first, y: firstY }}>
            <p className="ld-story-title">{demoExpenses.length} expenses</p>
            <p>Breakfast, boats, two nights at Hillview. Everyone paid for something.</p>
          </motion.div>
          <motion.div style={{ opacity: second, y: secondY }}>
            <p className="ld-story-title">{demoMembers.length} balances</p>
            <p>What each person paid, minus their share of what they joined in on.</p>
          </motion.div>
          <motion.div style={{ opacity: third, y: thirdY }}>
            <p className="ld-story-title">{demoSettlements.length} payments</p>
            <p>Make these and the whole trip is settled.</p>
          </motion.div>
        </div>

        {demoExpenses.map((expense, i) => {
          const payer = expense.payers[0].id;
          const order = (piled[payer] = (piled[payer] ?? -1) + 1);
          return (
            <FlyingReceipt
              key={`${expense.id}-${narrow}`}
              expense={expense}
              index={i}
              spot={spots[i % spots.length]}
              pileX={columns[demoMembers.findIndex((m) => m.id === payer)]}
              order={order}
              progress={progress}
            />
          );
        })}

        <motion.div className="ld-people" style={{ y: peopleY, scale: peopleScale }}>
          {demoBalances.map((b, i) => <BalanceColumn key={b.id} balance={b} index={i} progress={progress} />)}
        </motion.div>

        <div className="ld-payments">
          {demoSettlements.map((s, i) => <Payment key={s.from + s.to} payment={s} index={i} progress={progress} />)}
        </div>
      </div>
    </section>
  );
}
