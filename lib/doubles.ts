'use client';

import { useCallback, useMemo, useState } from 'react';
import { findDoubles } from './offline/changes';
import type { Expense } from './types';

const KEY = 'tripsplit:not-doubles';

function readKept(): string[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

/** Expenses that look like they were added twice, except pairs this user said to keep. */
export function useDoubles(expenses: Expense[]) {
  const [kept, setKept] = useState<string[]>(() => (typeof window === 'undefined' ? [] : readKept()));

  const doubles = useMemo(() => {
    const found = findDoubles(expenses);
    for (const [id, other] of found) {
      if (kept.includes([id, other.id].sort().join())) found.delete(id);
    }
    return found;
  }, [expenses, kept]);

  const keepBoth = useCallback((a: Expense, b: Expense) => {
    const next = [...readKept(), [a.id, b.id].sort().join()].slice(-200);
    setKept(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // Storage is blocked: the hint comes back next time
    }
  }, []);

  return { doubles, keepBoth };
}
