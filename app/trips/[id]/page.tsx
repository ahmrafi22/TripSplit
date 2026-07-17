'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Page, Expense, Member, TripRow } from '@/lib/types';
import { createClient } from '@/backend/lib/supabase/client';
import { useBreakpoint } from '@/lib/useBreakpoint';
import TopBar from '@/components/TopBar';
import TabBar from '@/components/TabBar';
import DashboardPage from '@/components/DashboardPage';
import SettlePage from '@/components/SettlePage';
import ProfilePage from '@/components/ProfilePage';
import DesktopTripView from '@/components/DesktopTripView';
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
  const bp = useBreakpoint();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<Page>('dashboard');
  const [direction, setDirection] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [trip, setTrip] = useState<TripRow | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [fetching, setFetching] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isDesktop = bp === 'desktop';
  const isTablet = bp === 'tablet';

  const pageOrder: Page[] = useMemo(
    () => isTablet ? ['dashboard', 'settle'] : ['dashboard', 'settle', 'profile'],
    [isTablet]
  );

  const handlePageChange = useCallback((newPage: Page) => {
    const oldIdx = pageOrder.indexOf(page);
    const newIdx = pageOrder.indexOf(newPage);
    setDirection(newIdx > oldIdx ? 1 : -1);
    setPage(newPage);
  }, [page, pageOrder]);

  const fetchTripData = useCallback(async () => {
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
  }, [tripId, router]);

  const refreshTripData = useCallback(async () => {
    try {
      const res = await fetch(`/api/trips/${tripId}`);
      if (!res.ok) return;
      const data = await res.json();
      setTrip(data.trip);
      setMembers(data.members || []);
      const raw: Expense[] = data.expenses || [];
      const unique = [...new Map(raw.map((e) => [e.id, e])).values()];
      setExpenses(unique);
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
          () => refreshTripData()
        )
        .on('postgres_changes',
          { event: '*', schema: 'public', table: 'trip_members', filter: `trip_id=eq.${tripId}` },
          () => refreshTripData()
        )
        .subscribe();
    });

    return () => {
      cancelled = true;
      if (channel) supabase.removeChannel(channel);
    };
  }, [router, tripId, fetchTripData, refreshTripData]);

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
        await refreshTripData();
      }
    } catch {
      // ignore
    }
    setSheetOpen(false);
    setEditingExpense(null);
  }, [tripId, refreshTripData]);

  const handleUpdateExpense = useCallback(async (expense: Expense) => {
    try {
      const res = await fetch(`/api/trips/${tripId}/expenses/${expense.id}`, {
        method: 'PATCH',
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
        await refreshTripData();
      }
    } catch {
      // ignore
    }
    setSheetOpen(false);
    setEditingExpense(null);
  }, [tripId, refreshTripData]);

  const handleDeleteExpense = useCallback(async (expense: Expense) => {
    setDeletingId(expense.id);
    try {
      const res = await fetch(`/api/trips/${tripId}/expenses/${expense.id}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        await refreshTripData();
      }
    } catch {
      // ignore
    } finally {
      setDeletingId(null);
    }
  }, [tripId, refreshTripData]);

  const handleEditExpense = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setSheetOpen(true);
  }, []);

  const handleSheetClose = useCallback(() => {
    setSheetOpen(false);
    setEditingExpense(null);
  }, []);

  const patchedMembers = useMemo(() => {
    if (!user?.avatar_url) return members;
    return members.map((m) =>
      m.user_id === user.id && !m.avatar_url ? { ...m, avatar_url: user.avatar_url } : m
    );
  }, [members, user]);

  const latestUpdate = useMemo(() => {
    if (expenses.length === 0) return undefined;
    return Math.max(...expenses.map((e) => e.ts));
  }, [expenses]);

  const frameClass = isDesktop ? 'frame layout-desktop' : isTablet ? 'frame layout-tablet' : 'frame';

  if (loading || fetching) {
    return (
      <div className={frameClass}>
        <div className="app">
          <div className="auth-loading"><RandomLetterSwap label="Loading..." fontSize={28} /></div>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className={frameClass}>
        <div className="app">
          <div className="auth-loading">Trip not found</div>
        </div>
      </div>
    );
  }

  // ── Desktop: all content visible, left scrolls / right fixed ──
  if (isDesktop) {
    return (
      <div className={frameClass}>
        <div className="app">
          <TopBar lastUpdate={latestUpdate} avatarUrl={user?.avatar_url} userName={user?.name} />
          <DesktopTripView
            tripName={trip.name}
            members={patchedMembers}
            expenses={expenses}
            onAddExpense={() => setSheetOpen(true)}
            userId={user?.id}
            onEditExpense={handleEditExpense}
            onDeleteExpense={handleDeleteExpense}
            deletingId={deletingId}
            user={user}
            onAvatarChange={(url) => {
              setUser((u) => u ? { ...u, avatar_url: url } : u);
              refreshTripData();
            }}
          />
        </div>
        <AddExpenseSheet
          open={sheetOpen}
          members={patchedMembers}
          onClose={handleSheetClose}
          onSubmit={editingExpense ? handleUpdateExpense : handleAddExpense}
          editingExpense={editingExpense}
        />
      </div>
    );
  }

  // ── Tablet / Mobile: tabbed views ──
  return (
    <div className={frameClass}>
      <div className="app">
        <TopBar lastUpdate={latestUpdate} avatarUrl={user?.avatar_url} userName={user?.name} />
        <div className="scroll" style={{ overflowX: 'hidden' }}>
          <AnimatePresence mode="popLayout" custom={direction}>
            <motion.div
              key={page}
              custom={direction}
              variants={{
                enter: (dir: number) => ({ x: dir > 0 ? '30%' : '-30%', opacity: 0 }),
                center: { x: 0, opacity: 1 },
                exit: (dir: number) => ({ x: dir > 0 ? '-30%' : '30%', opacity: 0 }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.2, ease: 'easeInOut' }}
            >
              {page === 'dashboard' ? (
                <DashboardPage
                  tripName={trip.name}
                  members={patchedMembers}
                  expenses={expenses}
                  onAddExpense={() => setSheetOpen(true)}
                  userId={user?.id}
                  onEditExpense={handleEditExpense}
                  onDeleteExpense={handleDeleteExpense}
                  deletingId={deletingId}
                />
              ) : page === 'settle' && isTablet ? (
                <div>
                  <SettlePage members={patchedMembers} expenses={expenses} />
                  <div style={{ padding: '0 16px 24px' }}>
                    <ProfilePage
                      members={patchedMembers}
                      expenses={expenses}
                      user={user!}
                      onAvatarChange={(url) => {
                        setUser((u) => u ? { ...u, avatar_url: url } : u);
                        refreshTripData();
                      }}
                    />
                  </div>
                </div>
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
            </motion.div>
          </AnimatePresence>
        </div>

        <TabBar
          active={page}
          onChange={handlePageChange}
          onBack={() => router.push('/trips')}
          tabCount={isTablet ? 2 : 3}
        />
      </div>

      <AddExpenseSheet
        open={sheetOpen}
        members={patchedMembers}
        onClose={handleSheetClose}
        onSubmit={editingExpense ? handleUpdateExpense : handleAddExpense}
        editingExpense={editingExpense}
      />
    </div>
  );
}