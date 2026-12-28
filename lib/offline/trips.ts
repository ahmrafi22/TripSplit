'use client';

import { useEffect, useMemo } from 'react';
import type { Expense, Member, TripRow } from '../types';
import { forgetTrip, getState, openTrip, saveTrip, savedTripIds, useOffline } from './store';
import { api } from './sync';

const SAVE_AHEAD = 5;

/** Saves the newest trips that were never opened here, so they work offline as well. */
export async function saveForOffline(trips: TripRow[]) {
  const saved = new Set(await savedTripIds());
  for (const { id } of trips.slice(0, SAVE_AHEAD)) {
    if (saved.has(id)) continue;
    const { ok, data } = await api<{ trip: TripRow; members: Member[]; expenses: Expense[] }>(`/api/trips/${id}`);
    if (ok) await saveTrip(id, { ...data, savedAt: Date.now() });
  }
}

/** Removes saved trips the user is no longer in, unless they still hold unsent changes. */
export async function cleanUpTrips(current: TripRow[]) {
  const keep = new Set([...current.map((t) => t.id), ...getState().changes.map((c) => c.tripId)]);
  for (const id of await savedTripIds()) {
    if (!keep.has(id)) await forgetTrip(id);
  }
}

/** Trips that are gone from the list but still have changes that were never sent. */
export function useEndedTrips() {
  const trips = useOffline((s) => s.trips);
  const changes = useOffline((s) => s.changes);
  const saved = useOffline((s) => s.saved);

  const unsent = useMemo(() => {
    const counts = new Map<string, number>();
    if (!trips) return counts;
    for (const { tripId } of changes) {
      if (!trips.some((t) => t.id === tripId)) counts.set(tripId, (counts.get(tripId) ?? 0) + 1);
    }
    return counts;
  }, [trips, changes]);

  useEffect(() => {
    for (const id of unsent.keys()) void openTrip(id); // to know its name
  }, [unsent]);

  return [...unsent].map(([id, n]) => ({ id, name: saved[id]?.trip.name ?? 'Trip', unsent: n }));
}
