'use client';

import { applyChanges, foldChange } from './changes';
import { readAll, remove, update } from './db';
import { addNotices, announce, countUp, getState, reload, setState, updateTrip } from './store';
import type { PendingChange, SyncRequest, SyncResult } from './types';

const TIMEOUT = 25_000;
const BATCH = 50;
const RETRY_AFTER = [1_000, 2_000, 4_000, 8_000, 15_000, 30_000];

export interface ApiResponse<T> {
  ok: boolean;
  status: number;
  data: T;
}

/** Calls one of the app's own endpoints. Throws only when the server can't be reached. */
export async function api<T = { error?: string }>(url: string, body?: unknown): Promise<ApiResponse<T>> {
  const abort = new AbortController();
  // A weak signal can leave a request hanging for minutes
  const timeout = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const res = await fetch(url, {
      signal: abort.signal,
      ...(body !== undefined && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
    const text = await res.text();
    connected();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      data = {};
    }
    return { ok: res.ok, status: res.status, data };
  } catch (error) {
    if (!getState().offline) setState({ offline: true });
    retryLater();
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

/* ---------- Trying again ---------- */

let attempts = 0;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

function connected() {
  attempts = 0;
  if (!getState().offline) return;
  setState({ offline: false });
  // Any request getting through means the waiting changes can go too
  if (!running) void sync();
}

function retryLater(delay = RETRY_AFTER[Math.min(attempts++, RETRY_AFTER.length - 1)]) {
  clearTimeout(retryTimer);
  retryTimer = setTimeout(() => {
    const { offline, behind } = getState();
    if (offline || behind) void reconnect();
  }, delay);
}

const refreshers = new Set<() => void>();

/** Runs a function whenever the app comes back online or back into view. */
export function onReconnect(refresh: () => void) {
  refreshers.add(refresh);
  return () => { refreshers.delete(refresh); };
}

function reconnectNow() {
  // Phones often report a connection slightly before it works, so start with quick retries
  attempts = 0;
  void reconnect();
}

async function reconnect() {
  // Hidden pages wait: becoming visible calls this again
  if (document.visibilityState !== 'visible') return;
  await sync();
  refreshers.forEach((refresh) => refresh());
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', reconnectNow);
  window.addEventListener('offline', () => setState({ offline: true }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') reconnectNow();
    else if (getState().changes.some((c) => !c.error)) void syncInBackground();
  });
}

/** Asks the browser to send the changes even if the app gets closed (Android and Chrome only). */
async function syncInBackground() {
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    await (registration as { sync?: { register: (tag: string) => Promise<void> } } | undefined)
      ?.sync?.register('changes');
  } catch {
    // Not supported or not allowed: they are sent the next time the app is open
  }
}

/* ---------- Sending changes ---------- */

/** Stores a change on this device, then sends it. Resolves once it is stored. */
export async function queueChange(change: Omit<PendingChange, 'userId' | 'editedAt'>) {
  const userId = getState().user?.id;
  if (!userId) throw new Error('Please log in again.');

  try {
    await update<PendingChange>('changes', change.id, (waiting) =>
      foldChange(waiting, { ...change, userId, editedAt: Date.now() })
    );
  } catch {
    throw new Error('Could not save on this device. Free up some storage and try again.');
  }
  await reload();
  announce();

  if (getState().offline) {
    setState({ behind: true });
    void syncInBackground();
    void navigator.storage?.persist?.();
  }
  void sync();
}

/** Gives up on the changes of a trip that no longer exists. */
export async function discardChanges(tripId: string) {
  const { changes } = getState();
  await Promise.all(changes.filter((c) => c.tripId === tripId).map((c) => remove('changes', c.id)));
  await reload();
  announce();
  refreshers.forEach((refresh) => refresh());
}

let running: Promise<void> | null = null;
let runAgain = false;

/** Sends all waiting changes. Never throws: whatever could not be sent keeps waiting. */
export function sync(): Promise<void> {
  if (running) {
    runAgain = true;
    return running;
  }
  running = withLock(sendAll)
    .catch(() => {
      if (getState().changes.length > 0) setState({ behind: true });
    })
    .finally(() => {
      running = null;
      if (runAgain) {
        runAgain = false;
        void sync();
      }
    });
  return running;
}

/** Only one tab, or the service worker, sends at a time. */
async function withLock(task: () => Promise<void>) {
  if (navigator.locks) await navigator.locks.request('tripsplit-sync', task);
  else await task();
}

async function sendAll() {
  for (;;) {
    const userId = getState().user?.id;
    const waiting = (await readAll<PendingChange>('changes'))
      .filter((c) => c.userId === userId && !c.error);
    if (!userId || waiting.length === 0) {
      if (getState().behind) setState({ behind: false });
      return;
    }

    const batch = waiting.slice(0, BATCH);
    // From here on the server may know about them, even if no reply arrives.
    // Not so without any network: then nothing can leave the device.
    await Promise.all(
      batch
        .filter((c) => c.isNew && !c.sent && navigator.onLine)
        .map((c) => update<PendingChange>('changes', c.id, (now) => now && { ...now, sent: true }))
    );

    const request: SyncRequest = {
      userId,
      sentAt: Date.now(),
      changes: batch.map(({ id, tripId, kind, isNew, expense, editedAt }) =>
        ({ id, tripId, kind, isNew, expense, editedAt })),
    };
    const res = await api<{ results?: SyncResult[] }>('/api/sync', request);

    if (res.status === 401 || res.status === 409) {
      setState({ needsLogin: true, verified: false });
      return;
    }
    if (getState().needsLogin) setState({ needsLogin: false });

    const settled = res.ok ? await settle(batch, res.data.results ?? []) : 0;
    if (settled < batch.length) {
      // The server is having trouble; don't hammer it
      setState({ behind: true });
      retryLater(30_000);
      return;
    }
  }
}

/** Stores what the server answered. Returns how many changes no longer have to be sent. */
async function settle(batch: PendingChange[], results: SyncResult[]): Promise<number> {
  const byId = new Map(results.map((r) => [r.id, r]));
  const final = batch.filter((c) => (byId.get(c.id)?.status ?? 'retry') !== 'retry');

  // First the saved trips, then the waiting changes: stopping in between only repeats a send
  const accepted = new Map<string, PendingChange[]>();
  for (const change of final) {
    const { status } = byId.get(change.id)!;
    if (status !== 'done' && status !== 'gone') continue;
    const applied = status === 'gone' ? { ...change, kind: 'delete' as const } : change;
    accepted.set(change.tripId, [...(accepted.get(change.tripId) ?? []), applied]);
  }
  await Promise.all(
    [...accepted].map(([tripId, changes]) =>
      updateTrip(tripId, (saved) => ({ ...saved, expenses: applyChanges(saved.expenses, changes) })))
  );

  await Promise.all(
    final.map((sent) => {
      const { status, error } = byId.get(sent.id)!;
      return update<PendingChange>('changes', sent.id, (now) => {
        // Edited again while it was being sent: the newer version still has to go
        if (!now || now.editedAt !== sent.editedAt) return now;
        return status === 'refused' ? { ...now, error: error ?? 'The server did not accept this change' } : undefined;
      });
    })
  );

  await addNotices(
    final.flatMap(({ id, expense }) => {
      const { status } = byId.get(id)!;
      if (status === 'gone') return [`“${expense.title}” was deleted on another device, so your change was not saved.`];
      if (status === 'stale') return [`“${expense.title}” has a newer edit from another device, so that one was kept.`];
      return [];
    })
  );

  countUp();
  await reload();
  announce();
  if (final.some((c) => byId.get(c.id)!.status === 'stale')) refreshers.forEach((refresh) => refresh());
  return final.length;
}
