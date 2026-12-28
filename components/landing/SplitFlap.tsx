'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView } from 'framer-motion';
import { useStill } from './useStill';

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const CODES = ['SY7L', 'K4QT', 'B9MX', 'TR2P'];
const FLIP_MS = 85;

/** Letter shown by a cell at a given step. Later cells keep flipping longer, like a departure board. */
function charAt(code: string, cell: number, step: number): string {
  const stop = 7 + cell * 4;
  return step >= stop ? code[cell] : CHARS[(step * 7 + cell * 11) % CHARS.length];
}
const LAST_STEP = 7 + 3 * 4 + 1; // one extra so the final letter finishes turning

function Flap({ char, prev, step }: { char: string; prev: string; step: number }) {
  return (
    <span className="ld-flap">
      <span className="ld-flap-half ld-flap-top"><i>{char}</i></span>
      <span className="ld-flap-half ld-flap-bottom"><i>{prev}</i></span>
      {char !== prev && (
        <span key={step} className="ld-flap-turn">
          <span className="ld-flap-half ld-flap-top"><i>{prev}</i></span>
          <span className="ld-flap-half ld-flap-bottom"><i>{char}</i></span>
        </span>
      )}
    </span>
  );
}

export default function SplitFlap() {
  const ref = useRef<HTMLButtonElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const still = useStill();
  const [turn, setTurn] = useState(0);
  const [step, setStep] = useState(0);
  const code = CODES[turn % CODES.length];

  useEffect(() => {
    if (!inView || still) return;
    const id = setInterval(() => {
      setStep((s) => {
        if (s >= LAST_STEP) clearInterval(id);
        return Math.min(s + 1, LAST_STEP);
      });
    }, FLIP_MS);
    return () => clearInterval(id);
  }, [inView, still, turn]);

  const shown = still ? LAST_STEP + 1 : step;

  return (
    <button
      ref={ref}
      type="button"
      className="ld-flaps"
      aria-label={`Example trip code ${code.split('').join(' ')}. Show another`}
      onClick={() => { setTurn((t) => t + 1); setStep(0); }}
    >
      {[0, 1, 2, 3].map((cell) => (
        <Flap
          key={cell}
          step={shown}
          char={charAt(code, cell, shown)}
          prev={charAt(code, cell, Math.max(shown - 1, 0))}
        />
      ))}
    </button>
  );
}
