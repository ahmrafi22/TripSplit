'use client';

import { useState, useEffect } from 'react';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

const queries = {
  mobile: '(max-width: 767px)',
  tablet: '(min-width: 768px) and (max-width: 1023px)',
  desktop: '(min-width: 1024px)',
};

export function useBreakpoint(): Breakpoint {
  const [bp, setBp] = useState<Breakpoint>('desktop');

  useEffect(() => {
    const listeners: (() => void)[] = [];

    for (const [key, q] of Object.entries(queries)) {
      const mq = window.matchMedia(q);
      const handler = () => {
        if (mq.matches) setBp(key as Breakpoint);
      };
      mq.addEventListener('change', handler);
      listeners.push(() => mq.removeEventListener('change', handler));
      if (mq.matches) setBp(key as Breakpoint);
    }

    return () => listeners.forEach((fn) => fn());
  }, []);

  return bp;
}
