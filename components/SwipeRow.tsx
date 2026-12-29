'use client';

import { useRef, type ReactNode } from 'react';

interface SwipeRowProps {
  children: ReactNode;
  /** Buttons that appear when the row is swiped to the left */
  actions: ReactNode;
}

/**
 * A row with actions behind a swipe. The swiping is the browser's own scrolling, so it
 * has the phone's real momentum and never fights with scrolling the page.
 * Only for touch: with a mouse, the actions have to be offered in another way.
 */
export default function SwipeRow({ children, actions }: SwipeRowProps) {
  const row = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={row}
      className="swipe"
      onClickCapture={(e) => {
        // The first tap on an open row closes it. A tap on an action does that too, and still counts.
        const { current } = row;
        if (!current || current.scrollLeft < 8) return;
        if (!(e.target as Element).closest('.swipe-actions')) {
          e.preventDefault();
          e.stopPropagation();
        }
        current.scrollTo({ left: 0, behavior: 'smooth' });
      }}
    >
      <div className="swipe-main">{children}</div>
      <div className="swipe-actions">{actions}</div>
    </div>
  );
}
