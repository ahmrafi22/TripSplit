import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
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

/** Height of the slider in globals.css. The middle of the thumb stays half of that from each end. */
const HEIGHT = 56;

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

/**
 * Sets a round amount by dragging. Any exact amount can still be typed.
 *
 * A real slider for the keyboard and screen readers, but dragged by hand: a finger can
 * start anywhere on it, like in Control Center, instead of having to hit the thumb.
 */
export default function AmountSlider({ amount, onChange }: AmountSliderProps) {
  const input = useRef<HTMLInputElement>(null);
  const drag = useRef({ x: 0, from: 0, travel: 1, moved: false, before: 0 });
  const [held, setHeld] = useState(false);
  const stop = closestStop(amount);

  const moveTo = (position: number) => {
    const next = Math.min(LAST, Math.max(0, Math.round(position)));
    // Holding still must not round an amount that was typed
    if (next !== stop) onChange(STOPS[next]);
  };

  /** Where on the scale a point of the screen is */
  const positionOf = (e: PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const half = (HEIGHT / 2) * (box.width / e.currentTarget.offsetWidth); // the demo phones are scaled down
    return ((e.clientX - box.left - half) / (box.width - 2 * half)) * LAST;
  };

  const down = (e: PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const box = e.currentTarget.getBoundingClientRect();
    const mouse = e.pointerType === 'mouse';
    drag.current = {
      x: e.clientX,
      from: mouse ? positionOf(e) : stop,
      travel: box.width - HEIGHT * (box.width / e.currentTarget.offsetWidth),
      moved: mouse,
      before: amount,
    };
    if (mouse) moveTo(positionOf(e));
    setHeld(true);
    input.current?.focus({ preventScroll: true }); // also puts the phone's keyboard away
  };

  const move = (e: PointerEvent<HTMLElement>) => {
    if (!held) return;
    const { x, from, travel, moved } = drag.current;
    if (!moved && Math.abs(e.clientX - x) < 4) return;
    drag.current.moved = true;
    moveTo(from + ((e.clientX - x) / travel) * LAST);
  };

  const up = (e: PointerEvent<HTMLElement>) => {
    if (held && !drag.current.moved) moveTo(positionOf(e)); // a tap goes straight there
    setHeld(false);
  };

  // The finger turned out to be scrolling the sheet
  const cancel = () => {
    if (held && drag.current.moved) onChange(drag.current.before);
    setHeld(false);
  };

  return (
    <div className={`amount-slider${held ? ' is-held' : ''}${stop === 0 ? ' is-zero' : ''}`} style={{ '--at': stop / LAST } as CSSProperties}>
      <div
        className="amount-track"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
      >
        <input
          ref={input}
          type="range"
          min={0}
          max={LAST}
          value={stop}
          onChange={(e) => onChange(STOPS[Number(e.target.value)])}
          aria-label="Amount slider"
          aria-valuetext={money(amount)}
        />
      </div>
      <div className="amount-marks" aria-hidden="true">
        {MARKS.map(({ at, label }) => (
          <span key={at} className={at <= stop ? 'is-passed' : undefined} style={{ left: `${(at / LAST) * 100}%` }}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
