'use client';

import { useRef, useState } from 'react';
import NumberFlow from '@number-flow/react';
import {
  motion, useInView, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform,
} from 'framer-motion';
import { FiEdit2, FiTrash2 } from 'react-icons/fi';
import { CATEGORIES } from '@/lib/constants';
import { dayGroupLabel, money, spendingByCategory } from '@/lib/helpers';
import { CategoryKey } from '@/lib/types';
import { useMounted } from '@/lib/useMounted';
import Avatar from '../Avatar';
import BoardingPass from '../BoardingPass';
import CategoryIcon from '../CategoryIcon';
import { demoExpenses, demoMembers, demoTripName, expenseById, memberById } from './demoTrip';
import Receipt from './Receipt';
import SplitFlap from './SplitFlap';
import { useStill } from './useStill';

const dinner = expenseById('e7');

function SplitTile() {
  const [here, setHere] = useState<string[]>(demoMembers.map((m) => m.id));
  const each = Math.round(dinner.amount / here.length);

  const toggle = (id: string) =>
    setHere((prev) => (prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id]));

  return (
    <article className="ld-tile ld-tile-split">
      <div className="ld-tile-text">
        <h3>Split it with whoever was there</h3>
        <p>
          Someone skipped dinner? Tap to leave them out. The cost is shared equally between the people you pick, and it
          stays out of everyone else&rsquo;s balance.
        </p>
      </div>
      <div className="ld-split">
        <div className="ld-split-head">
          <span>{dinner.title}</span>
          <span>{money(dinner.amount)}</span>
        </div>
        <div className="ld-bill" aria-hidden>
          {demoMembers.map((m) => (
            <span
              key={m.id}
              className={here.includes(m.id) ? '' : 'is-out'}
              style={{ background: m.color }}
            >
              <i>{m.name}</i>
            </span>
          ))}
        </div>
        <div className="ld-split-row">
          <div className="ld-split-people" role="group" aria-label="Who was at dinner">
            {demoMembers.map((m) => (
              <button key={m.id} type="button" aria-pressed={here.includes(m.id)} aria-label={m.name} onClick={() => toggle(m.id)}>
                <Avatar member={m} size={52} />
              </button>
            ))}
          </div>
          <p className="ld-split-each">
            <strong><NumberFlow value={each} prefix="৳" /></strong> each
          </p>
        </div>
      </div>
    </article>
  );
}

function PayersTile() {
  return (
    <article className="ld-tile ld-tile-payers">
      <div className="ld-tile-text">
        <h3>Two people paid? Add both</h3>
        <p>Enter what each of them put in. TripSplit checks that it adds up to the bill.</p>
      </div>
      <div className="ld-payers" aria-hidden>
        {dinner.payers.map((p) => (
          <div key={p.id}>
            <Avatar member={memberById(p.id)} size={30} />
            <span>{memberById(p.id).name}</span>
            <b>{money(p.amount)}</b>
          </div>
        ))}
      </div>
    </article>
  );
}

function OwnerTile() {
  return (
    <article className="ld-tile ld-tile-owner">
      <div className="ld-tile-text">
        <h3>Your expenses stay yours</h3>
        <p>Everyone on the trip can see a cost. Only the person who added it can change it.</p>
      </div>
      <div className="ld-owner" aria-hidden>
        <div>
          <Avatar member={memberById('m2')} size={30} />
          <span>Street Food Feast</span>
          <i><FiEdit2 size={14} /></i>
          <i><FiTrash2 size={14} /></i>
        </div>
        <div>
          <Avatar member={memberById('m3')} size={30} />
          <span>Shared CNG to Airport</span>
          <em>View only</em>
        </div>
      </div>
    </article>
  );
}

function PassTile() {
  const mounted = useMounted();
  const still = useStill();
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const x = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const y = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const rotateY = useTransform(x, (v) => -14 + v * 22);
  const rotateX = useTransform(y, (v) => 10 - v * 16);

  return (
    <article
      ref={ref}
      className="ld-tile ld-tile-pass"
      onPointerMove={(e) => {
        if (still || e.pointerType !== 'mouse') return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left) / r.width - 0.5);
        y.set((e.clientY - r.top) / r.height - 0.5);
      }}
      onPointerLeave={() => { x.set(0); y.set(0); }}
    >
      <div className="ld-tile-text">
        <h3>The whole trip on one boarding pass</h3>
        <p>Total spent, how many costs so far and what it works out to per person, at the top of every trip.</p>
      </div>
      <div className="ld-pass-stage" aria-hidden>
        <motion.div className="ld-pass" style={still ? undefined : { rotateX, rotateY }}>
          {mounted && inView && <BoardingPass tripName={demoTripName} members={demoMembers} expenses={demoExpenses} />}
        </motion.div>
      </div>
    </article>
  );
}

function CategoryTile() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const spending = spendingByCategory(demoExpenses);
  const max = spending[0][1];

  return (
    <article className="ld-tile ld-tile-cats">
      <div className="ld-tile-text">
        <h3>See where the money went</h3>
        <p>Food, transport, hotel, shopping and fun, added up as you go.</p>
      </div>
      <div ref={ref} className={`ld-bars${inView ? ' is-in' : ''}`}>
        {spending.map(([key, amount], i) => {
          const c = CATEGORIES[key as CategoryKey];
          return (
            <div key={key} className="ld-bar">
              <span className="ld-bar-amount">{money(amount)}</span>
              <span
                className="ld-bar-fill"
                style={{ height: `${Math.max((amount / max) * 100, 22)}%`, background: c.color, transitionDelay: `${i * 70}ms` }}
              >
                <CategoryIcon category={key as CategoryKey} size={18} />
              </span>
              <span className="ld-bar-label">{c.label}</span>
            </div>
          );
        })}
      </div>
    </article>
  );
}

// A spread across the whole trip, newest first
const byTime = ['e1', 'e2', 'e7', 'e8', 'e10', 'e3', 'e12', 'e4', 'e5'].map(expenseById);
const STACK = 5; // cards visible at once

function TimelineTile() {
  const mounted = useMounted();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.75', 'end 0.35'] });
  const [front, setFront] = useState(0);

  // Scrolling the page flips back through the trip, one expense at a time
  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setFront(Math.min(Math.floor(v * byTime.length), byTime.length - 1));
  });

  return (
    <article ref={ref} className="ld-tile ld-tile-time">
      <div className="ld-tile-text">
        <h3>Every day, in order</h3>
        <p>Costs line up by day as people add them. Keep scrolling to flip back through the trip.</p>
        {mounted && (
          <ol className="ld-days" aria-hidden>
            {byTime.map((e, i) => (
              <li key={e.id} className={i === front ? 'is-on' : ''}>
                <span>{i > 0 && dayGroupLabel(byTime[i - 1].ts) === dayGroupLabel(e.ts) ? '' : dayGroupLabel(e.ts)}</span>
                {new Date(e.ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
              </li>
            ))}
          </ol>
        )}
      </div>
      <div className="ld-stack" aria-hidden>
        {byTime.map((e, i) => {
          const depth = i - front;
          return (
            <motion.div
              key={e.id}
              className="ld-stack-card"
              initial={false}
              animate={depth < 0
                ? { y: 150, scale: 1.08, opacity: 0 }
                : { y: depth * -46, scale: 1 - depth * 0.075, opacity: depth < STACK ? 1 : 0 }}
              transition={{ type: 'spring', stiffness: 210, damping: 28 }}
              style={{ zIndex: byTime.length - i, filter: `brightness(${1 - Math.max(depth, 0) * 0.07})` }}
            >
              <Receipt expense={e} />
            </motion.div>
          );
        })}
      </div>
    </article>
  );
}

export default function Bento() {
  return (
    <section id="features" className="ld-features">
      <h2>The details that keep a trip friendly</h2>
      <div className="ld-bento">
        <SplitTile />
        <article className="ld-tile ld-tile-code">
          <SplitFlap />
          <div className="ld-tile-text">
            <h3>Four characters and they&rsquo;re in</h3>
            <p>Every trip gets a short code. Send it to the group chat, and anyone who types it in joins straight away.</p>
          </div>
        </article>
        <PayersTile />
        <PassTile />
        <OwnerTile />
        <CategoryTile />
        <TimelineTile />
      </div>
    </section>
  );
}
