'use client';

import { useEffect, useState } from 'react';

type Direction = 'push' | 'pop';

let next: Direction | undefined;

/** Call right before navigating, so the next page slides in from the matching side. */
export function going(direction: Direction) {
  next = direction;
}

/** How this page was reached from inside the app. Undefined when it was opened directly. */
export function useEntrance(): Direction | undefined {
  const [direction] = useState(() => next);
  useEffect(() => { next = undefined; }, []);
  return direction;
}
