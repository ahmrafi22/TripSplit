'use client';

import { useSyncExternalStore } from 'react';

export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

const TABLET = '(min-width: 768px)';
const DESKTOP = '(min-width: 1024px)';

function subscribe(onChange: () => void) {
  const lists = [window.matchMedia(TABLET), window.matchMedia(DESKTOP)];
  lists.forEach((mq) => mq.addEventListener('change', onChange));
  return () => lists.forEach((mq) => mq.removeEventListener('change', onChange));
}

function getSnapshot(): Breakpoint {
  if (window.matchMedia(DESKTOP).matches) return 'desktop';
  return window.matchMedia(TABLET).matches ? 'tablet' : 'mobile';
}

const getServerSnapshot = (): Breakpoint => 'desktop';

export function useBreakpoint(): Breakpoint {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
