import { memo, useState, type RefObject } from 'react';
import NumberFlow from '@number-flow/react';
import { useThrottled } from '@/lib/useThrottled';
import AmountSlider from './AmountSlider';

// The spring from NumberFlow's own slider example: quick enough to keep up with a finger
const SPRING =
  'linear(0, 0.0033 0.8%, 0.0263 2.39%, 0.0896 4.77%, 0.4676 15.12%, 0.5688, 0.6553, 0.7274, 0.7862, 0.8336 31.04%, 0.8793, 0.9132 38.99%, 0.9421 43.77%, 0.9642 49.34%, 0.9796 55.71%, 0.9893 62.87%, 0.9952 71.62%, 0.9983 82.76%, 0.9996 99.47%)';
const ROLL = { duration: 500, easing: SPRING };
const FADE = { duration: 250, easing: 'ease-out' };
const FORMAT = { maximumFractionDigits: 2 };

// Rolling takes half a second anyway, so more updates than this only cost a slow phone its frames
const UPDATE_EVERY = 90;

/** The amount, with digits that roll to the next one while the slider changes it. */
const RollingAmount = memo(function RollingAmount({ amount }: { amount: number }) {
  return (
    <NumberFlow
      value={useThrottled(amount, UPDATE_EVERY)}
      locales="en-US"
      format={FORMAT}
      transformTiming={ROLL}
      opacityTiming={FADE}
      isolate
      aria-hidden="true"
    />
  );
});

interface AmountFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
}

/** The amount, large. Its digits roll while the slider moves; tap it to type an exact one. */
export default function AmountField({ id, value, onChange, inputRef }: AmountFieldProps) {
  const [typing, setTyping] = useState(false);
  const amount = parseFloat(value) || 0;
  const size = value.length > 7 ? ' is-long' : '';

  return (
    <div className="amount-field">
      <label
        className={`amount-value${typing ? ' is-typing' : ''}${amount === 0 ? ' is-empty' : ''}${size}`}
        htmlFor={id}
      >
        <span className="sr-only">Amount</span>
        <span className="cur" aria-hidden="true">৳</span>
        <span className="amount-digits">
          <input
            ref={inputRef}
            id={id}
            type="number"
            step="any"
            placeholder="0"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => setTyping(true)}
            onBlur={() => setTyping(false)}
            onWheel={(e) => e.currentTarget.blur()} // scrolling must not change the amount
            style={{ width: `${Math.max(1, value.length) + 0.15}ch` }}
            inputMode="decimal"
            enterKeyHint="done"
            autoComplete="off"
          />
          <RollingAmount amount={amount} />
        </span>
      </label>
      <AmountSlider
        amount={amount}
        onChange={(next) => onChange(next === 0 ? '' : String(next))}
      />
    </div>
  );
}
