'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Page, Expense, Member, TripRow } from '@/lib/types';
import { createClient } from '@/backend/lib/supabase/client';
import TopBar from '@/components/TopBar';
import TabBar from '@/components/TabBar';
import DashboardPage from '@/components/DashboardPage';
import SettlePage from '@/components/SettlePage';
import ProfilePage from '@/components/ProfilePage';
import AddExpenseSheet from '@/components/AddExpenseSheet';
import RandomLetterSwap from '@/components/RandomLetterSwap';

interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
}

export default function TripDetailPage() {
  const router = useRouter();
  const params = useParams();
  const tripId = params.id as string;

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<Page>('dashboard');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [trip, setTrip] = useState<TripRow | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [fetching, setFetching] = useState(true);

  const refreshTripData = useCallback(async () => {
    try {
      const res = await fetch(`/api/trips/${tripId}`);
      if (!res.ok) return;
      const data = await res.json();
      setTrip(data.trip);
      setMembers(data.members || []);
      setExpenses(data.expenses || []);
    } catch { /* ignore */ }
  }, [tripId]);

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;

    supabase.auth.getUser().then(({ data }) => {
      if (cancelled) return;
      if (!data.user) {
        router.replace('/join');
        return;
      }
      setUser({
        id: data.user.id,
        email: data.user.email ?? '',
        name: data.user.user_metadata?.name ?? '',
        avatar_url: data.user.user_metadata?.avatar_url ?? null,
      });
      setLoading(false);
      fetchTripData();

      channel = supabase
        .channel(`trip-${tripId}`)
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'expenses', filter: `trip_id=eq.${tripId}` },
          (payload) => { console.log('realtime expenses', payload); refreshTripData(); }
        )
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'trip_members', filter: `trip_id=eq.${tripId}` },
          (payload) => { console.log('realtime members', payload); refreshTripData(); }
        )
        .subscribe((status) => console.log('realtime status', status));
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [router, tripId, refreshTripData]);

  async function fetchTripData() {
    setFetching(true);
    try {
      const res = await fetch(`/api/trips/${tripId}`);
      if (!res.ok) {
        router.replace('/trips');
        return;
      }
      const data = await res.json();
      setTrip(data.trip);
      setMembers(data.members || []);
      setExpenses(data.expenses || []);
    } catch {
      router.replace('/trips');
    } finally {
      setFetching(false);
    }
  }

  const handleAddExpense = useCallback(async (expense: Expense) => {
    try {
      const res = await fetch(`/api/trips/${tripId}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: expense.title,
          category: expense.category,
          amount: expense.amount,
          payers: expense.payers,
          split: expense.split,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setExpenses((prev) => [...prev, data.expense]);
      }
    } catch {
      // ignore
    }
    setSheetOpen(false);
  }, [tripId]);

  // Patch current user's member entry with their auth avatar
  // (covers cases where trip_members.avatar_url is stale or null)
  const patchedMembers = useMemo(() => {
    if (!user?.avatar_url) return members;
    return members.map((m) =>
      m.user_id === user.id && !m.avatar_url ? { ...m, avatar_url: user.avatar_url } : m
    );
  }, [members, user?.id, user?.avatar_url]);

  const latestUpdate = useMemo(() => {
    if (expenses.length === 0) return undefined;
    return Math.max(...expenses.map((e) => e.ts));
  }, [expenses]);

  if (loading || fetching) {
    return (
      <div className="frame">
        <div className="app">
          <div className="auth-loading"><RandomLetterSwap label="Loading..." fontSize={28} /></div>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="frame">
        <div className="app">
          <div className="auth-loading">Trip not found</div>
        </div>
      </div>
    );
  }

  return (
    <div className="frame">
      <div className="app">
        <TopBar lastUpdate={latestUpdate} avatarUrl={user?.avatar_url} userName={user?.name} />
        <div className="scroll">
          {page === 'dashboard' ? (
            <DashboardPage
              tripName={trip.name}
              members={patchedMembers}
              expenses={expenses}
              onAddExpense={() => setSheetOpen(true)}
            />
          ) : page === 'settle' ? (
            <SettlePage members={patchedMembers} expenses={expenses} />
          ) : (
            <ProfilePage
              members={patchedMembers}
              expenses={expenses}
              user={user!}
              onAvatarChange={(url) => {
                setUser((u) => u ? { ...u, avatar_url: url } : u);
                refreshTripData();
              }}
            />
          )}
        </div>

        <TabBar active={page} onChange={setPage} onBack={() => router.push('/trips')} />
      </div>

      <AddExpenseSheet
        open={sheetOpen}
        members={patchedMembers}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleAddExpense}
      />
    </div>
  );
}
