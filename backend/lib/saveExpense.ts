import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import type { ExpenseInput } from './expenses';

/** 'gone': it was deleted. 'stale': a newer edit is already saved. */
export type SaveOutcome = { result: 'saved' | 'gone' | 'stale' } | { result: 'failed'; error: PostgrestError };

export interface SaveRequest extends ExpenseInput {
  id: string;
  tripId: string;
  userId: string;
  /** True for an add. Repeating an add updates the expense instead of duplicating it. */
  isNew: boolean;
  createdAt: Date;
  editedAt: Date;
}

/** The database functions come from migration 009, which may not have been run yet. */
const missingFunction = (error: PostgrestError) =>
  error.code === 'PGRST202' || error.code === '42883';

export async function saveExpense(supabase: SupabaseClient, e: SaveRequest): Promise<SaveOutcome> {
  const { data, error } = await supabase.rpc('save_expense', {
    p_id: e.id,
    p_trip_id: e.tripId,
    p_is_new: e.isNew,
    p_title: e.title,
    p_category: e.category,
    p_amount: e.amount,
    p_payers: e.payers,
    p_split: e.split,
    p_created_at: e.createdAt.toISOString(),
    p_edited_at: e.editedAt.toISOString(),
  });

  if (!error) return { result: data as 'saved' | 'gone' | 'stale' };
  if (missingFunction(error)) return saveInSteps(supabase, e);
  return { result: 'failed', error };
}

/** Deletes the user's own expense. Deleting one that is already gone succeeds. */
export async function deleteExpense(
  supabase: SupabaseClient,
  id: string,
  userId: string
): Promise<PostgrestError | null> {
  const { error } = await supabase.rpc('delete_expense', { p_id: id });
  if (!error || !missingFunction(error)) return error;

  const fallback = await supabase.from('expenses').delete().eq('id', id).eq('created_by', userId);
  return fallback.error;
}

/** Saves with separate requests, undoing them when one fails. */
async function saveInSteps(supabase: SupabaseClient, e: SaveRequest): Promise<SaveOutcome> {
  const { id, title, category, amount } = e;
  const payerRows = e.payers.map((p) => ({ expense_id: id, member_id: p.id, amount: p.amount }));
  const splitRows = e.split.map((memberId) => ({ expense_id: id, member_id: memberId }));

  if (e.isNew) {
    const { error } = await supabase.from('expenses').insert({
      id,
      trip_id: e.tripId,
      title,
      category,
      amount,
      created_by: e.userId,
      created_at: e.createdAt.toISOString(),
    });

    if (!error) {
      const payers = await supabase.from('expense_payers').insert(payerRows);
      const splits = payers.error ? payers : await supabase.from('expense_splits').insert(splitRows);
      if (!splits.error) return { result: 'saved' };
      await supabase.from('expenses').delete().eq('id', id);
      return { result: 'failed', error: splits.error };
    }
    // Anything but "already exists" is a real failure; a repeated add continues as an edit
    if (error.code !== '23505') return { result: 'failed', error };
  }

  const { data: existing, error: findError } = await supabase
    .from('expenses')
    .select('id')
    .eq('id', id)
    .eq('trip_id', e.tripId)
    .eq('created_by', e.userId)
    .maybeSingle();
  if (findError) return { result: 'failed', error: findError };
  if (!existing) return { result: 'gone' };

  const [oldPayers, oldSplits] = await Promise.all([
    supabase.from('expense_payers').select('id').eq('expense_id', id),
    supabase.from('expense_splits').select('id').eq('expense_id', id),
  ]);
  const readError = oldPayers.error || oldSplits.error;
  if (readError) return { result: 'failed', error: readError };

  // Write the new rows before removing the old ones, so a failed insert
  // can be undone and never leaves the expense without payers or splits.
  const newPayers = await supabase.from('expense_payers').insert(payerRows).select('id');
  if (newPayers.error) return { result: 'failed', error: newPayers.error };

  const newSplits = await supabase.from('expense_splits').insert(splitRows).select('id');
  if (newSplits.error) {
    await supabase.from('expense_payers').delete().in('id', newPayers.data.map((r) => r.id));
    return { result: 'failed', error: newSplits.error };
  }

  const oldPayersGone = await supabase
    .from('expense_payers').delete().in('id', oldPayers.data!.map((r) => r.id));
  if (oldPayersGone.error) return { result: 'failed', error: oldPayersGone.error };

  const oldSplitsGone = await supabase
    .from('expense_splits').delete().in('id', oldSplits.data!.map((r) => r.id));
  if (oldSplitsGone.error) return { result: 'failed', error: oldSplitsGone.error };

  // Last, because this is the change that tells other devices to refetch
  const { error } = await supabase.from('expenses').update({ title, category, amount }).eq('id', id);
  return error ? { result: 'failed', error } : { result: 'saved' };
}
