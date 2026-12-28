import type { CSSProperties } from 'react';
import { money } from '@/lib/helpers';

// Up to each amount, the slider moves in steps of this size: a cup of tea needs
// finer steps than a hotel, and an even scale would leave no room for small amounts
const SCALE = [
  { upTo: 500, step: 10 },
  { upTo: 2_000, step: 50 },
  { upTo: 5_000, step: 100 },
  { upTo: 20_000, step: 500 },
  { upTo: 50_000, step: 1_000 },
];

const STOPS = [0];
const MARKS = [{ at: 0, label: '0' }];
for (const { upTo, step } of SCALE) {
  for (let amount = STOPS[STOPS.length - 1] + step; amount <= upTo; amount += step) STOPS.push(amount);
  MARKS.push({ at: STOPS.length - 1, label: upTo < 1_000 ? String(upTo) : `${upTo / 1_000}k` });
}
const LAST = STOPS.length - 1;

/** The stop closest to an amount that may have been typed. Larger amounts stay at the end. */
function closestStop(amount: number): number {
  const above = STOPS.findIndex((stop) => stop >= amount);
  if (above < 0) return LAST;
  if (above === 0) return 0;
  return amount - STOPS[above - 1] < STOPS[above] - amount ? above - 1 : above;
}

interface AmountSliderProps {
  amount: number;
  onChange: (amount: number) => void;
}

/** Sets a round amount by dragging. Any exact amount can still be typed. */
export default function AmountSlider({ amount, onChange }: AmountSliderProps) {
  const stop = closestStop(amount);

  return (
    <div className="amount-slider" style={{ '--at': stop / LAST } as CSSProperties}>
      <input
        type="range"
        min={0}
        max={LAST}
        value={stop}
        onChange={(e) => onChange(STOPS[Number(e.target.value)])}
        aria-label="Amount slider"
        aria-valuetext={money(amount)}
      />
      <div className="amount-marks" aria-hidden="true">
        {MARKS.map(({ at, label }) => (
          <span key={at} style={{ left: `${(at / LAST) * 100}%` }}>{label}</span>
        ))}
      </div>
    </div>
  );
}
