'use client';

import { useSyncExternalStore } from 'react';

let minute = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function tick() {
  minute = Math.floor(Date.now() / 60_000);
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  if (!timer) {
    timer = setInterval(tick, 60_000);
    document.addEventListener('visibilitychange', tick);
  }
  return () => {
    listeners.delete(onChange);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
      document.removeEventListener('visibilitychange', tick);
    }
  };
}

/** Renders again every minute, so "5m ago" stays true while the app is left open. */
export function useMinute(): number {
  return useSyncExternalStore(subscribe, () => minute, () => 0);
}
