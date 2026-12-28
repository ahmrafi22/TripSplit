'use client';

import { useSyncExternalStore } from 'react';
import type { TripRow } from '../types';
import { reuseUnchanged } from './changes';
import { clear, read, readAll, readKeys, remove, update, write } from './db';
import type { PendingChange, SavedTrip } from './types';

export interface Account {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
}

interface State {
  /** False until the device's saved data has been read */
  ready: boolean;
  user: Account | null;
  /** The login was confirmed online since the app was opened */
  verified: boolean;
  /** Null when no trip list was ever saved on this device */
  trips: TripRow[] | null;
  /** Saved trips read so far; null when this device has no copy */
  saved: Record<string, SavedTrip | null>;
  /** The signed-in user's changes that have not reached the server */
  changes: PendingChange[];
  /** What happened to changes that could not be kept as they were */
  notices: string[];
  /** The last request did not get through */
  offline: boolean;
  /** Changes could not be sent right away, so it is worth showing progress */
  behind: boolean;
  /** The session ended while changes were waiting */
  needsLogin: boolean;
}

const initial: State = {
  ready: false,
  user: null,
  verified: false,
  trips: null,
  saved: {},
  changes: [],
  notices: [],
  offline: false,
  behind: false,
  needsLogin: false,
};

let state = initial;
const listeners = new Set<() => void>();

export const getState = () => state;

export function setState(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  return () => { listeners.delete(onChange); };
}

/** Reads from the offline store. The selector must return a value that is part of the state. */
export function useOffline<T>(select: (state: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state), () => select(initial));
}

/* ---------- Loading what is saved on this device ---------- */

const tripKey = (id: string) => `trip:${id}`;

function sharing(before: SavedTrip | null | undefined, after: SavedTrip): SavedTrip {
  return {
    ...after,
    members: reuseUnchanged(before?.members, after.members),
    expenses: reuseUnchanged(before?.expenses, after.expenses),
  };
}

let channel: BroadcastChannel | null = null;

/** Tells the app's other tabs that the saved data changed. */
export const announce = (message: 'changed' | 'signed-out' = 'changed') => channel?.postMessage(message);

let loading: Promise<void> | undefined;

export function load(): Promise<void> {
  loading ??= (async () => {
    if ('BroadcastChannel' in window) {
      channel = new BroadcastChannel('tripsplit');
      channel.onmessage = ({ data }) => {
        if (data === 'signed-out') window.location.reload(); // ends up on the login page
        else {
          version++;
          void reload();
        }
      };
    }
    const [user, trips] = await Promise.all([
      read<Account>('data', 'user'),
      read<TripRow[]>('data', 'trips'),
    ]).catch(() => [undefined, undefined]);
    setState({ user: user ?? null, trips: trips ?? null, offline: !navigator.onLine });
    await reload();
    setState({ ready: true, behind: state.changes.length > 0 });
  })();
  return loading;
}

/** Counts up whenever sent changes were stored, so a response from before that can be recognised. */
let version = 0;
export const dataVersion = () => version;
export const countUp = () => { version++; };

/** Reads the waiting changes and opened trips again after they were changed on disk. */
export async function reload() {
  const before = state.saved;
  const ids = Object.keys(before);
  const [all, notices, ...saved] = await Promise.all([
    readAll<PendingChange>('changes'),
    read<string[]>('data', 'notices'),
    ...ids.map((id) => read<SavedTrip>('data', tripKey(id))),
  ]);
  setState({
    changes: all.filter((c) => c.userId === state.user?.id),
    notices: notices ?? [],
    // Anything that arrived from the server while this was reading is newer
    saved: {
      ...state.saved,
      ...Object.fromEntries(
        ids.flatMap((id, i) => {
          if (state.saved[id] !== before[id]) return [];
          const fromDisk = saved[i];
          return [[id, fromDisk ? sharing(before[id], fromDisk) : null]];
        })
      ),
    },
  });
}

export async function openTrip(id: string) {
  if (state.saved[id]) return;
  const saved = await read<SavedTrip>('data', tripKey(id)).catch(() => undefined);
  // A response from the server may have arrived first
  if (!state.saved[id]) setState({ saved: { ...state.saved, [id]: saved ?? null } });
}

/* ---------- Saving ---------- */

// A full disk must not break the app: it then just has less to show offline
const optional = (saving: Promise<void>) => saving.catch(() => {});

export async function setAccount(user: Account) {
  const previous = state.user;
  if (JSON.stringify(previous) === JSON.stringify(user)) return;
  if (previous && previous.id !== user.id) {
    setState({ trips: null, saved: {}, notices: [] });
    await optional(clear('data'));
  }
  setState({ user });
  await optional(write('data', 'user', user));
  if (previous?.id !== user.id) await reload();
}

export async function saveTrip(id: string, latest: SavedTrip) {
  const saved = sharing(state.saved[id], latest);
  setState({ saved: { ...state.saved, [id]: saved } });
  await optional(write('data', tripKey(id), saved));

  // Someone who opened a trip by its link has not loaded the list, but needs it offline
  const row = { ...saved.trip, member_count: saved.members.length };
  const listed = state.trips?.find((t) => t.id === id);
  if (listed?.name === row.name && listed.member_count === row.member_count) return;
  await saveTripList(
    listed ? state.trips!.map((t) => (t === listed ? row : t)) : [row, ...(state.trips ?? [])]
  );
}

export async function updateTrip(id: string, change: (saved: SavedTrip) => SavedTrip) {
  await update<SavedTrip>('data', tripKey(id), (saved) => saved && change(saved));
}

export async function forgetTrip(id: string) {
  const saved = { ...state.saved };
  delete saved[id];
  setState({ saved, trips: state.trips?.filter((t) => t.id !== id) ?? null });
  await optional(remove('data', tripKey(id)));
}

export async function saveTripList(trips: TripRow[]) {
  setState({ trips });
  await optional(write('data', 'trips', trips));
}

export async function savedTripIds(): Promise<string[]> {
  const all = await readKeys('data').catch(() => []);
  return all.filter((key) => key.startsWith(tripKey(''))).map((key) => key.slice(tripKey('').length));
}

export async function addNotices(notices: string[]) {
  if (notices.length === 0) return;
  await optional(update<string[]>('data', 'notices', (old) => [...(old ?? []), ...notices].slice(-5)));
}

export async function clearNotices() {
  setState({ notices: [] });
  await optional(remove('data', 'notices'));
  announce();
}

/** Removes everything this device holds for the signed-in user, including unsent changes. */
export async function forgetAccount() {
  const { changes } = state;
  setState({ ...initial, ready: true });
  await optional(clear('data'));
  await Promise.all(changes.map((c) => optional(remove('changes', c.id))));
  navigator.serviceWorker?.controller?.postMessage({ type: 'forget' });
  announce('signed-out');
}
