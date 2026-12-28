'use client';

import { useState, useCallback, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Page, Expense } from '@/lib/types';
import { relTime } from '@/lib/helpers';
import { useBreakpoint } from '@/lib/useBreakpoint';
import { useDoubles } from '@/lib/doubles';
import { setAccount, useOffline } from '@/lib/offline/store';
import { useTrip } from '@/lib/offline/useTrip';
import TopBar from '@/components/TopBar';
import TabBar from '@/components/TabBar';
import DashboardPage from '@/components/DashboardPage';
import SettlePage from '@/components/SettlePage';
import ProfilePage from '@/components/ProfilePage';
import DesktopTripView from '@/components/DesktopTripView';
import AddExpenseSheet from '@/components/AddExpenseSheet';
import EmptyState from '@/components/EmptyState';
import RandomLetterSwap from '@/components/RandomLetterSwap';
import SyncBar from '@/components/SyncBar';
import TripEnded from '@/components/TripEnded';

export default function TripDetailPage() {
  const router = useRouter();
  const params = useParams();
  const tripId = params.id as string;
  const bp = useBreakpoint();

  const {
    user, trip, members, expenses, savedAt, changes, ended, unavailable,
    refresh, addExpense, updateExpense, deleteExpense,
  } = useTrip(tripId);
  const { doubles, keepBoth } = useDoubles(expenses);

  const [selectedPage, setPage] = useState<Page>('dashboard');
  const [direction, setDirection] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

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

  const handleSheetClose = useCallback(() => {
    setSheetOpen(false);
    setEditingExpense(null);
  }, []);

  // Closes as soon as the expense is stored on this device; sending it happens in the background.
  // Throws on failure so the sheet stays open with the user's input and shows the error.
  const handleSubmit = useCallback(async (expense: Expense) => {
    await (editingExpense ? updateExpense(expense) : addExpense(expense));
    handleSheetClose();
  }, [editingExpense, addExpense, updateExpense, handleSheetClose]);

  const handleDeleteExpense = useCallback(async (expense: Expense) => {
    if (!confirm(`Delete "${expense.title}"? This cannot be undone.`)) return;
    try {
      await deleteExpense(expense);
    } catch {
      alert('Could not delete the expense. Please try again.');
    }
  }, [deleteExpense]);

  const handleEditExpense = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setSheetOpen(true);
  }, []);

  const handleAvatarChange = useCallback((url: string) => {
    if (user) void setAccount({ ...user, avatar_url: url });
    void refresh();
  }, [user, refresh]);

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

  const offline = useOffline((s) => s.offline);
  const settleNotice = offline && savedAt
    ? `You’re offline and this was last updated ${relTime(savedAt).toLowerCase()}. Others may have added expenses since, so check again online before anyone pays.`
    : undefined;

  const frameClass = isDesktop ? 'frame layout-desktop' : isTablet ? 'frame layout-tablet' : 'frame';

  // The trip was never opened on this device, so there is nothing to show offline
  if (unavailable) {
    return (
      <div className={frameClass}>
        <div className="app">
          <TopBar onBack={() => router.push('/trips')} />
          <EmptyState
            title="This trip isn’t saved here yet"
            subtitle="Open it once while you’re online. After that it works offline too."
          />
        </div>
      </div>
    );
  }

  if (!trip || !user) {
    return (
      <div className={frameClass}>
        <div className="app">
          <div className="auth-loading"><RandomLetterSwap label="Loading..." fontSize={28} /></div>
        </div>
      </div>
    );
  }

  const status = ended
    ? <TripEnded tripId={tripId} changes={changes} />
    : <SyncBar savedAt={savedAt} />;

  // ── Desktop: all content visible, left scrolls / right fixed ──
  if (isDesktop) {
    return (
      <div className={frameClass}>
        <div className="app">
          <TopBar
            lastUpdate={latestUpdate}
            avatarUrl={user.avatar_url}
            userName={user.name}
            onBack={() => router.push('/trips')}
          />
          {status}
          <DesktopTripView
            tripName={trip.name}
            members={patchedMembers}
            expenses={expenses}
            onAddExpense={() => setSheetOpen(true)}
            userId={user.id}
            onEditExpense={handleEditExpense}
            onDeleteExpense={handleDeleteExpense}
            doubles={doubles}
            onKeepBoth={keepBoth}
            settleNotice={settleNotice}
            user={user}
            onAvatarChange={handleAvatarChange}
          />
        </div>
        <AddExpenseSheet
          open={sheetOpen}
          members={patchedMembers}
          onClose={handleSheetClose}
          onSubmit={handleSubmit}
          editingExpense={editingExpense}
          userId={user.id}
        />
      </div>
    );
  }

  // ── Tablet / Mobile: tabbed views ──
  return (
    <div className={frameClass}>
      <div className="app">
        <TopBar lastUpdate={latestUpdate} avatarUrl={user.avatar_url} userName={user.name} />
        {status}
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
                  userId={user.id}
                  onEditExpense={handleEditExpense}
                  onDeleteExpense={handleDeleteExpense}
                  doubles={doubles}
                  onKeepBoth={keepBoth}
                />
              ) : page === 'settle' && isTablet ? (
                <div>
                  <SettlePage members={patchedMembers} expenses={expenses} notice={settleNotice} />
                  <div style={{ padding: '0 16px 24px' }}>
                    <ProfilePage
                      expenses={expenses}
                      user={user}
                      onAvatarChange={handleAvatarChange}
                    />
                  </div>
                </div>
              ) : page === 'settle' ? (
                <SettlePage members={patchedMembers} expenses={expenses} notice={settleNotice} />
              ) : (
                <ProfilePage
                  expenses={expenses}
                  user={user}
                  onAvatarChange={handleAvatarChange}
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
        onSubmit={handleSubmit}
        editingExpense={editingExpense}
        userId={user.id}
      />
    </div>
  );
}
