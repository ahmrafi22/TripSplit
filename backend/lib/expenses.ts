import type { SupabaseClient } from '@supabase/supabase-js';
import { CATEGORIES } from '@/lib/constants';
import { CategoryKey, Expense, Payer } from '@/lib/types';

interface ExpenseRow {
  id: string;
  title: string;
  category: CategoryKey;
  amount: number | string;
  created_at: string;
  created_by: string;
  expense_payers: { member_id: string; amount: number | string }[] | null;
  expense_splits: { member_id: string }[] | null;
}

/**
 * Loads a trip's expenses with payers and splits in one query. Fetching the
 * child rows separately would silently truncate at the API row limit and
 * produce wrong balances on larger trips.
 */
export async function fetchExpenses(supabase: SupabaseClient, tripId: string) {
  const { data, error } = await supabase
    .from('expenses')
    .select('*, expense_payers(member_id, amount), expense_splits(member_id)')
    .eq('trip_id', tripId)
    .order('created_at', { ascending: false });

  if (error) return { expenses: null, error };

  const expenses: Expense[] = ((data ?? []) as ExpenseRow[]).map((e) => ({
    id: e.id,
    title: e.title,
    category: e.category,
    amount: Number(e.amount),
    ts: new Date(e.created_at).getTime(),
    created_by: e.created_by,
    payers: (e.expense_payers ?? []).map((p) => ({ id: p.member_id, amount: Number(p.amount) })),
    split: (e.expense_splits ?? []).map((s) => s.member_id),
  }));

  return { expenses, error: null };
}

export interface ExpenseInput {
  title: string;
  category: CategoryKey;
  amount: number;
  payers: Payer[];
  split: string[];
}

type ParseResult = { input: ExpenseInput; error?: undefined } | { input?: undefined; error: string };

/** Validates an expense payload against the ids of the trip's members. */
export function parseExpense(body: Record<string, unknown>, memberIds: Set<string>): ParseResult {
  const { title, category, amount, payers, split } = body;

  if (typeof title !== 'string' || !title.trim()) return { error: 'Title is required' };
  if (typeof category !== 'string' || !Object.hasOwn(CATEGORIES, category)) {
    return { error: 'Invalid category' };
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    return { error: 'Enter a valid amount' };
  }
  if (!Array.isArray(payers) || payers.length === 0) return { error: 'Select who paid' };
  if (!Array.isArray(split) || split.length === 0) {
    return { error: 'Select who this should be split between' };
  }

  const cleanPayers: Payer[] = [];
  for (const p of payers) {
    if (!p || !memberIds.has(p.id)) return { error: 'Payer is not a member of this trip' };
    if (typeof p.amount !== 'number' || !Number.isFinite(p.amount) || p.amount < 0) {
      return { error: 'Invalid payer amount' };
    }
    cleanPayers.push({ id: p.id, amount: p.amount });
  }
  if (new Set(cleanPayers.map((p) => p.id)).size !== cleanPayers.length) {
    return { error: 'Duplicate payer' };
  }
  // Same tolerance as the form (0.5), plus slack for floating point
  const paid = cleanPayers.reduce((s, p) => s + p.amount, 0);
  if (Math.abs(paid - amount) > 0.501) {
    return { error: 'Payer amounts must add up to the total' };
  }

  if (!split.every((id) => memberIds.has(id))) {
    return { error: 'Split includes someone who is not in this trip' };
  }

  return {
    input: {
      title: title.trim(),
      category: category as CategoryKey,
      amount,
      payers: cleanPayers,
      split: [...new Set(split as string[])],
    },
  };
}

/** Ids of the trip's members. Empty when the caller is not a member (RLS hides the rows). */
export async function fetchMemberIds(supabase: SupabaseClient, tripId: string) {
  const { data, error } = await supabase
    .from('trip_members')
    .select('id')
    .eq('trip_id', tripId);

  return { memberIds: new Set((data ?? []).map((m) => m.id as string)), error };
}
