'use client';

import { useState, useCallback, useEffect, useMemo, useRef } from 'react';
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
  const [selectedPage, setPage] = useState<Page>('dashboard');
  const [direction, setDirection] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [trip, setTrip] = useState<TripRow | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isDesktop = bp === 'desktop';
  const isTablet = bp === 'tablet';
  // Tablet has no Profile tab: the profile sits under Overview (e.g. after rotating a phone)
  const page: Page = isTablet && selectedPage === 'profile' ? 'settle' : selectedPage;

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

  // Only the newest request may update state, so a slow older response can't undo it
  const requestSeq = useRef(0);

  const refreshTripData = useCallback(async () => {
    const seq = ++requestSeq.current;
    const res = await fetch(`/api/trips/${tripId}`);
    if (seq !== requestSeq.current) return;
    if (!res.ok) {
      // Trip deleted or no longer accessible; other errors keep what is on screen
      if (res.status === 403 || res.status === 404) router.replace('/trips');
      throw new Error('Could not load trip');
    }
    const data = await res.json();
    if (seq !== requestSeq.current) return;
    setTrip(data.trip);
    setMembers(data.members || []);
    setExpenses(data.expenses || []);
  }, [tripId, router]);

  const refreshQuietly = useCallback(
    () => refreshTripData().catch(() => { /* next update retries */ }),
    [refreshTripData]
  );

  useEffect(() => {
    const supabase = createClient();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    // One save touches several rows, so wait for the burst to finish
    const scheduleRefresh = () => {
      clearTimeout(timer);
      timer = setTimeout(refreshQuietly, 250);
    };

    // Phones drop the realtime connection in the background
    const onVisible = () => {
      if (channel && document.visibilityState === 'visible') scheduleRefresh();
    };
    document.addEventListener('visibilitychange', onVisible);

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
      refreshTripData()
        .catch(() => { if (!cancelled) router.replace('/trips'); });

      channel = supabase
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
        .subscribe();
    });

    return () => {
      cancelled = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisible);
      if (channel) supabase.removeChannel(channel);
    };
  }, [router, tripId, refreshTripData, refreshQuietly]);

  // Throws on failure so the sheet stays open with the user's input and shows the error
  const saveExpense = useCallback(async (url: string, method: 'POST' | 'PATCH', expense: Expense) => {
    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: expense.title,
          category: expense.category,
          amount: expense.amount,
          payers: expense.payers,
          split: expense.split,
        }),
      });
    } catch {
      throw new Error('Network error. Please try again.');
    }
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      throw new Error(data?.error || 'Could not save the expense. Please try again.');
    }
    await refreshQuietly();
    setSheetOpen(false);
    setEditingExpense(null);
  }, [refreshQuietly]);

  const handleAddExpense = useCallback(
    (expense: Expense) => saveExpense(`/api/trips/${tripId}/expenses`, 'POST', expense),
    [saveExpense, tripId]
  );

  const handleUpdateExpense = useCallback(
    (expense: Expense) => saveExpense(`/api/trips/${tripId}/expenses/${expense.id}`, 'PATCH', expense),
    [saveExpense, tripId]
  );

  const handleDeleteExpense = useCallback(async (expense: Expense) => {
    if (!confirm(`Delete "${expense.title}"? This cannot be undone.`)) return;
    setDeletingId(expense.id);
    try {
      const res = await fetch(`/api/trips/${tripId}/expenses/${expense.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error();
      await refreshQuietly();
    } catch {
      alert('Could not delete the expense. Please try again.');
    } finally {
      setDeletingId(null);
    }
  }, [tripId, refreshQuietly]);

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

  // A failed first load redirects to /trips, so no trip here means it is still loading
  if (loading || !trip) {
    return (
      <div className={frameClass}>
        <div className="app">
          <div className="auth-loading"><RandomLetterSwap label="Loading..." fontSize={28} /></div>
        </div>
      </div>
    );
  }

  // ── Desktop: all content visible, left scrolls / right fixed ──
  if (isDesktop) {
    return (
      <div className={frameClass}>
        <div className="app">
          <TopBar
            lastUpdate={latestUpdate}
            avatarUrl={user?.avatar_url}
            userName={user?.name}
            onBack={() => router.push('/trips')}
          />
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
              refreshQuietly();
            }}
          />
        </div>
        <AddExpenseSheet
          open={sheetOpen}
          members={patchedMembers}
          onClose={handleSheetClose}
          onSubmit={editingExpense ? handleUpdateExpense : handleAddExpense}
          editingExpense={editingExpense}
        userId={user?.id}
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
                      expenses={expenses}
                      user={user!}
                      onAvatarChange={(url) => {
                        setUser((u) => u ? { ...u, avatar_url: url } : u);
                        refreshQuietly();
                      }}
                    />
                  </div>
                </div>
              ) : page === 'settle' ? (
                <SettlePage members={patchedMembers} expenses={expenses} />
              ) : (
                <ProfilePage
                  expenses={expenses}
                  user={user!}
                  onAvatarChange={(url) => {
                    setUser((u) => u ? { ...u, avatar_url: url } : u);
                    refreshQuietly();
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
        userId={user?.id}
      />
    </div>
  );
}
