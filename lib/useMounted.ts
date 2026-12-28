'use client';

import { useSyncExternalStore } from 'react';

const noop = () => () => {};

/** False during server rendering and hydration, then true. For content that depends on the current time. */
export function useMounted(): boolean {
  return useSyncExternalStore(noop, () => true, () => false);
}
