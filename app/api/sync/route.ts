import { NextRequest, NextResponse } from 'next/server';
import { isAuthRetryableFetchError, type PostgrestError, type SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/backend/lib/supabase/server';
import { fetchMemberIds, parseExpense } from '@/backend/lib/expenses';
import { readBody } from '@/backend/lib/http';
import { deleteExpense, saveExpense } from '@/backend/lib/saveExpense';
import type { SyncResult } from '@/lib/offline/types';

const MAX_CHANGES = 50;
const AT_ONCE = 5;
const CLOCK_TOLERANCE = 2 * 60_000;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Bad data, broken references and missing permission fail the same way every time. */
function fromError(id: string, error: PostgrestError): SyncResult {
  const permanent = /^(22|23)/.test(error.code) || error.code === '42501';
  return permanent
    ? { id, status: 'refused', error: 'The server did not accept this change' }
    : { id, status: 'retry', error: error.message };
}

/** Applies changes that were made on a device, possibly offline and possibly sent before. */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    // A failed check is not a logged out user: let the device try again later
    const status = isAuthRetryableFetchError(authError) ? 503 : 401;
    return NextResponse.json({ error: 'Unauthorized' }, { status });
  }

  const { userId, sentAt, changes } = await readBody(request);
  if (userId !== user.id) {
    return NextResponse.json({ error: 'Signed in as someone else' }, { status: 409 });
  }
  if (!Array.isArray(changes) || changes.length > MAX_CHANGES) {
    return NextResponse.json({ error: 'Invalid changes' }, { status: 400 });
  }

  const offset = typeof sentAt === 'number' ? Date.now() - sentAt : 0;
  const skew = Math.abs(offset) > CLOCK_TOLERANCE ? offset : 0;
  const toDate = (ts: unknown) => {
    const date = new Date(typeof ts === 'number' ? ts + skew : NaN);
    return Number.isNaN(date.getTime()) ? new Date() : date;
  };

  // One lookup per trip, however many changes it has
  const members = new Map<string, ReturnType<typeof fetchMemberIds>>();
  const membersOf = (tripId: string) => {
    if (!members.has(tripId)) members.set(tripId, fetchMemberIds(supabase, tripId));
    return members.get(tripId)!;
  };

  const results: SyncResult[] = [];
  const queue = [...changes];
  await Promise.all(
    Array.from({ length: Math.min(AT_ONCE, queue.length) }, async () => {
      for (let change = queue.shift(); change !== undefined; change = queue.shift()) {
        results.push(await apply(supabase, user.id, change, membersOf, toDate));
      }
    })
  );

  return NextResponse.json({ results });
}

async function apply(
  supabase: SupabaseClient,
  userId: string,
  change: unknown,
  membersOf: (tripId: string) => ReturnType<typeof fetchMemberIds>,
  toDate: (ts: unknown) => Date
): Promise<SyncResult> {
  const { id, tripId, kind, isNew, expense, editedAt } = isObject(change) ? change : {};
  if (typeof id !== 'string' || !UUID.test(id) || typeof tripId !== 'string' || !UUID.test(tripId)) {
    return { id: String(id), status: 'refused', error: 'Invalid change' };
  }

  if (kind === 'delete') {
    const error = await deleteExpense(supabase, id, userId);
    return error ? fromError(id, error) : { id, status: 'done' };
  }

  const { memberIds, error: memberError } = await membersOf(tripId);
  if (memberError) return fromError(id, memberError);
  if (memberIds.size === 0) {
    return { id, status: 'refused', error: 'This trip was deleted, or you are no longer in it' };
  }

  const fields = isObject(expense) ? expense : {};
  const { input, error: inputError } = parseExpense(fields, memberIds);
  if (!input) return { id, status: 'refused', error: inputError };

  const saved = await saveExpense(supabase, {
    ...input,
    id,
    tripId,
    userId,
    isNew: isNew === true,
    createdAt: toDate(fields.ts),
    editedAt: toDate(editedAt),
  });

  if (saved.result === 'failed') return fromError(id, saved.error);
  return { id, status: saved.result === 'saved' ? 'done' : saved.result };
}
