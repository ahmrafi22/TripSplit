'use client';

import { useReducedMotion } from 'framer-motion';
import { useMounted } from '@/lib/useMounted';

/**
 * True when the visitor asked for reduced motion. The server can't know the
 * setting, so it reads as false until hydration is done to keep markup matching.
 */
export function useStill(): boolean {
  const reduced = useReducedMotion();
  return useMounted() && !!reduced;
}
