'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/backend/lib/supabase/client';
import type { Expense, Member, TripRow } from '../types';
import { withChanges } from './changes';
import { dataVersion, forgetTrip, getState, openTrip, saveTrip, useOffline } from './store';
import { api, onReconnect, queueChange } from './sync';
import { useAccount } from './useAccount';

interface TripResponse {
  trip: TripRow;
  members: Member[];
  expenses: Expense[];
}

/** crypto.randomUUID is missing on pages opened without https, such as a phone testing a dev server. */
function newId(): string {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const hex = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
}

/**
 * A trip with everything needed to use it offline: shown from this device first,
 * kept up to date while online, and changed through the list of waiting changes.
 */
export function useTrip(tripId: string) {
  const router = useRouter();
  const { user, checkLogin } = useAccount();
  const userId = user?.id;
  const ready = useOffline((s) => s.ready);
  const verified = useOffline((s) => s.verified);
  const offline = useOffline((s) => s.offline);
  const saved = useOffline((s) => s.saved[tripId]);
  const allChanges = useOffline((s) => s.changes);
  /** The trip was deleted, or the user is no longer in it */
  const [ended, setEnded] = useState(false);

  const changes = useMemo(() => allChanges.filter((c) => c.tripId === tripId), [allChanges, tripId]);
  const expenses = useMemo(
    () => withChanges(saved?.expenses ?? [], changes),
    [saved?.expenses, changes]
  );

  // One request at a time. Updates that arrive meanwhile are covered by a single extra one.
  const refreshing = useRef(false);
  const refreshAgain = useRef(false);

  const refresh = useCallback(async () => {
    if (refreshing.current) {
      refreshAgain.current = true;
      return;
    }
    refreshing.current = true;
    try {
      do {
        refreshAgain.current = false;
        const version = dataVersion();
        const { ok, status, data } = await api<TripResponse>(`/api/trips/${tripId}`);
        if (status === 401) {
          await checkLogin();
        } else if (status === 403 || status === 404) {
          if (getState().changes.some((c) => c.tripId === tripId)) {
            setEnded(true); // keep showing it: these changes exist nowhere else
          } else {
            await forgetTrip(tripId);
            router.replace('/trips');
          }
        } else if (ok && version !== dataVersion()) {
          // Changes were sent in the meantime and this response may not have them yet
          refreshAgain.current = true;
        } else if (ok) {
          setEnded(false);
          await saveTrip(tripId, {
            trip: data.trip,
            members: data.members ?? [],
            expenses: data.expenses ?? [],
            savedAt: Date.now(),
          });
        } else if (!getState().saved[tripId]) {
          router.replace('/trips'); // a server problem, and no saved copy to show instead
        }
      } while (refreshAgain.current);
    } catch {
      // Offline: the saved copy stays on screen and reconnecting refreshes it
    } finally {
      refreshing.current = false;
    }
  }, [tripId, router, checkLogin]);

  useEffect(() => {
    if (!ready) return;
    void openTrip(tripId).then(refresh);
    return onReconnect(refresh);
  }, [ready, tripId, refresh]);

  // Live updates need a confirmed login, or the server would not send any
  useEffect(() => {
    if (!verified || !userId) return;
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let joined = false;

    // Waits for bursts to finish. The random part keeps a group from asking all at once.
    const scheduleRefresh = () => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 250 + Math.random() * 250);
    };

    const channel = supabase
      .channel(`trip-${tripId}`)
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'expenses', filter: `trip_id=eq.${tripId}` },
        scheduleRefresh
      )
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'trip_members', filter: `trip_id=eq.${tripId}` },
        scheduleRefresh
      )
      // Splits are written after the expense row; without this, other devices
      // could refetch too early and show an expense with nobody in it
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'expense_splits' },
        scheduleRefresh
      )
      .subscribe((status) => {
        if (status !== 'SUBSCRIBED') return;
        // Updates sent while the connection was down are not repeated
        if (joined) scheduleRefresh();
        joined = true;
      });

    return () => {
      clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [verified, userId, tripId, refresh]);

  const addExpense = useCallback((expense: Expense) => {
    const id = newId();
    return queueChange({
      id, tripId, kind: 'save', isNew: true, expense: { ...expense, id, created_by: getState().user?.id },
    });
  }, [tripId]);

  const updateExpense = useCallback((expense: Expense) =>
    queueChange({ id: expense.id, tripId, kind: 'save', isNew: false, expense }), [tripId]);

  const deleteExpense = useCallback((expense: Expense) =>
    queueChange({ id: expense.id, tripId, kind: 'delete', isNew: false, expense }), [tripId]);

  return {
    user,
    trip: saved?.trip ?? null,
    members: saved?.members ?? [],
    expenses,
    savedAt: saved?.savedAt,
    changes,
    ended,
    /** Offline, and this device has no copy of the trip */
    unavailable: offline && saved === null,
    refresh,
    addExpense,
    updateExpense,
    deleteExpense,
  };
}
