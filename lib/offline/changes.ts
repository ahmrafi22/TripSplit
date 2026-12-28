import type { Expense } from '../types';
import type { PendingChange } from './types';

/**
 * Combines a new change with the one already waiting for the same expense, so each
 * expense is sent once however often it was edited. Undefined: nothing left to send.
 */
export function foldChange(
  waiting: PendingChange | undefined,
  next: PendingChange
): PendingChange | undefined {
  if (!waiting) return next;
  // Added and deleted before the server ever heard of it
  if (next.kind === 'delete' && waiting.isNew && !waiting.sent) return undefined;
  return {
    ...next,
    isNew: waiting.isNew,
    sent: waiting.sent,
    editedAt: Math.max(next.editedAt, waiting.editedAt + 1),
  };
}

/** The expenses as the user should see them: the saved ones plus the changes still waiting. */
export function withChanges(expenses: Expense[], changes: PendingChange[]): Expense[] {
  if (changes.length === 0) return expenses;
  const waiting = new Map(changes.map((c) => [c.id, c]));

  const show = (change: PendingChange, saved?: Expense): Expense[] => {
    if (change.kind === 'delete' && !change.error) return [];
    const expense = change.kind === 'delete' ? saved ?? change.expense : change.expense;
    return [{ ...expense, sync: change.error ? 'refused' : 'waiting', syncError: change.error }];
  };

  const result = expenses.flatMap((expense) => {
    const change = waiting.get(expense.id);
    if (!change) return [expense];
    waiting.delete(expense.id);
    return show(change, expense);
  });
  return result.concat([...waiting.values()].flatMap((change) => show(change)));
}

/** The saved expenses after the server accepted these changes. */
export function applyChanges(expenses: Expense[], accepted: PendingChange[]): Expense[] {
  const ids = new Set(accepted.map((c) => c.id));
  return [
    ...accepted.filter((c) => c.kind === 'save').map((c) => c.expense),
    ...expenses.filter((e) => !ids.has(e.id)),
  ];
}

/**
 * Takes over the objects that did not change, so a refresh only redraws what is new.
 * Returns the old list itself when nothing changed at all.
 */
export function reuseUnchanged<T extends { id: string }>(before: T[] | undefined, after: T[]): T[] {
  if (!before) return after;
  const known = new Map(before.map((item) => [item.id, item]));
  const result = after.map((item) => {
    const old = known.get(item.id);
    return old && JSON.stringify(old) === JSON.stringify(item) ? old : item;
  });
  const same = result.length === before.length && result.every((item, i) => item === before[i]);
  return same ? before : result;
}

const DOUBLE_WINDOW = 12 * 3600_000;

/**
 * Finds expenses that two people probably both added, which happens when a group is
 * offline: different authors, but the same payers and amounts within half a day.
 * Maps each expense's id to its double.
 */
export function findDoubles(expenses: Expense[]): Map<string, Expense> {
  const doubles = new Map<string, Expense>();
  const seen = new Map<string, Expense[]>();

  for (const expense of expenses) {
    if (!expense.created_by) continue;
    const key = expense.payers.map((p) => `${p.id}:${p.amount}`).sort().join('|');
    const similar = seen.get(key);
    if (!similar) {
      seen.set(key, [expense]);
      continue;
    }
    const other = similar.find(
      (e) => e.created_by !== expense.created_by && Math.abs(e.ts - expense.ts) < DOUBLE_WINDOW
    );
    if (other) {
      doubles.set(expense.id, other);
      if (!doubles.has(other.id)) doubles.set(other.id, expense);
    }
    similar.push(expense);
  }
  return doubles;
}
