'use client';

import Link from 'next/link';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { useMounted } from '@/lib/useMounted';
import DesktopTripView from '../DesktopTripView';
import TopBar from '../TopBar';
import { demoExpenses, demoMembers, demoTripName, expenseById } from './demoTrip';
import PhoneApp from './PhoneApp';
import Receipt from './Receipt';
import { useStill } from './useStill';

const noop = () => {};
const spring = { stiffness: 140, damping: 26, mass: 0.4 };

export default function Hero() {
  const mounted = useMounted();
  const still = useStill();
  const { scrollY } = useScroll();
  const scroll = useSpring(scrollY, spring);

  // Pointer position across the stage, -0.5 to 0.5
  const px = useSpring(useMotionValue(0), spring);
  const py = useSpring(useMotionValue(0), spring);

  // The window starts tipped back and lies flat as you scroll; nearer layers travel further
  const rotateX = useTransform(() => (still ? 0 : 24 - Math.min(scroll.get() / 520, 1) * 24 - py.get() * 3));
  const rotateY = useTransform(() => (still ? 0 : px.get() * 5));
  const scale = useTransform(scroll, [0, 520], [0.94, 1]);
  const sunY = useTransform(scroll, [0, 900], [0, 190]);
  const phoneX = useTransform(px, (v) => v * -26);
  const phoneY = useTransform(scroll, [0, 900], [36, -90]);
  const cardX = useTransform(px, (v) => v * -46);
  const cardY = useTransform(scroll, [0, 900], [30, -170]);

  return (
    <section
      className="ld-hero"
      onPointerMove={(e) => {
        if (still || e.pointerType !== 'mouse') return;
        px.set(e.clientX / window.innerWidth - 0.5);
        py.set(e.clientY / window.innerHeight - 0.5);
      }}
    >
      <div className="ld-hero-copy">
        <h1>
          <span>Split expenses,</span>
          <span>not friendships.</span>
        </h1>
        <p>
          Everyone adds what they paid on the trip. TripSplit works out who pays whom, so nobody has to do the math.
        </p>
        <div className="ld-actions">
          <Link href="/join?mode=signup" className="ld-btn">Start a trip</Link>
          <a href="#try" className="ld-btn ld-btn-quiet">Try it on this page</a>
        </div>
      </div>

      <div className="ld-stage" aria-hidden>
        <motion.div className="ld-sun" style={still ? undefined : { y: sunY }}><i /></motion.div>
        <div className="ld-ground" />

        <div className="ld-window-rise">
          <motion.div className="ld-window" style={still ? undefined : { rotateX, rotateY, scale }} inert>
            <div className="ld-window-inner">
              {mounted && (
                <div className="frame layout-desktop">
                  <div className="app">
                    <TopBar userName="Aisha" />
                    <DesktopTripView
                      tripName={demoTripName}
                      members={demoMembers}
                      expenses={demoExpenses}
                      onAddExpense={noop}
                    />
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <motion.div className="ld-hero-phone" style={still ? undefined : { x: phoneX, y: phoneY }}>
          <PhoneApp expenses={demoExpenses} initialPage="settle" owner="Rafi" />
        </motion.div>

        <motion.div className="ld-float" style={still ? undefined : { x: cardX, y: cardY }}>
          <Receipt expense={expenseById('e6')} />
        </motion.div>
      </div>
    </section>
  );
}
