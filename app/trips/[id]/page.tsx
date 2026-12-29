'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { FiWifiOff } from 'react-icons/fi';
import { Page, Expense } from '@/lib/types';
import { ask } from '@/lib/dialog';
import { going, useEntrance } from '@/lib/entrance';
import { relTime, withDistinctColors } from '@/lib/helpers';
import { typeOf } from '@/lib/tripTypes';
import { useBreakpoint } from '@/lib/useBreakpoint';
import { TripTypeProvider } from '@/lib/useTripType';
import { useDoubles } from '@/lib/doubles';
import { setAccount, useOffline } from '@/lib/offline/store';
import { useTrip } from '@/lib/offline/useTrip';
import TopBar from '@/components/TopBar';
import TabBar from '@/components/TabBar';
import TabPages, { useScrolledTabs } from '@/components/TabPages';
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

  const entrance = useEntrance();
  const { scrolled, onScrolled } = useScrolledTabs();
  const [selectedPage, setPage] = useState<Page>('dashboard');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  const isDesktop = bp === 'desktop';
  const isTablet = bp === 'tablet';
  // Tablet has no Profile tab: the profile sits under Overview (e.g. after rotating a phone)
  const page: Page = isTablet && selectedPage === 'profile' ? 'settle' : selectedPage;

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
    const sure = await ask({
      title: `Delete “${expense.title}”?`,
      text: 'It is removed for everyone on the trip. This can’t be undone.',
      confirm: 'Delete',
    });
    if (!sure) return;
    try {
      await deleteExpense(expense);
    } catch {
      void ask({ title: 'Could not delete the expense', text: 'Please try again.' });
    }
  }, [deleteExpense]);

  const handleAdd = useCallback(() => setSheetOpen(true), []);

  const handleEditExpense = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setSheetOpen(true);
  }, []);

  const handleAvatarChange = useCallback((url: string) => {
    if (user) void setAccount({ ...user, avatar_url: url });
    void refresh();
  }, [user, refresh]);

  const patchedMembers = useMemo(() => {
    const shown = withDistinctColors(members);
    if (!user?.avatar_url) return shown;
    return shown.map((m) =>
      m.user_id === user.id && !m.avatar_url ? { ...m, avatar_url: user.avatar_url } : m
    );
  }, [members, user]);

  const latestUpdate = useMemo(() => {
    if (expenses.length === 0) return undefined;
    return Math.max(...expenses.map((e) => e.ts));
  }, [expenses]);

  const tripName = trip?.name;
  useEffect(() => {
    if (!tripName) return;
    const before = document.title;
    document.title = `${tripName} · TripSplit`;
    return () => { document.title = before; };
  }, [tripName]);

  const offline = useOffline((s) => s.offline);
  const settleNotice = offline && savedAt
    ? `You’re offline and this was last updated ${relTime(savedAt).toLowerCase()}. Others may have added expenses since, so check again online before anyone pays.`
    : undefined;

  const frameClass = isDesktop ? 'frame layout-desktop' : isTablet ? 'frame layout-tablet' : 'frame';

  const goBack = () => {
    going('pop');
    router.push('/trips');
  };

  // The trip was never opened on this device, so there is nothing to show offline
  if (unavailable) {
    return (
      <div className={frameClass}>
        <div className="app" data-enter={entrance}>
          <TopBar compact={!isDesktop} onBack={goBack} />
          <EmptyState
            title="This trip isn’t saved here yet"
            subtitle="Open it once while you’re online. After that it works offline too."
            icon={<FiWifiOff size={36} strokeWidth={1.5} />}
          />
        </div>
      </div>
    );
  }

  if (!trip || !user) {
    return (
      <div className={frameClass}>
        <div className="app" data-enter={entrance}>
          <div className="auth-loading"><RandomLetterSwap label="Loading..." /></div>
        </div>
      </div>
    );
  }

  const status = ended
    ? <TripEnded tripId={tripId} changes={changes} />
    : <SyncBar savedAt={savedAt} />;

  const dashboard = {
    tripName: trip.name,
    tripCode: ended ? undefined : trip.code,
    members: patchedMembers,
    expenses,
    onAddExpense: handleAdd,
    userId: user.id,
    onEditExpense: handleEditExpense,
    onDeleteExpense: handleDeleteExpense,
    doubles,
    onKeepBoth: keepBoth,
  };
  const settle = (
    <SettlePage members={patchedMembers} expenses={expenses} userId={user.id} notice={settleNotice} />
  );
  const profile = (
    <ProfilePage expenses={expenses} members={patchedMembers} user={user} onAvatarChange={handleAvatarChange} />
  );
  return (
    <TripTypeProvider value={typeOf(trip)}>
      <div className={frameClass}>
        <meta name="theme-color" content="#0F3330" />
        {/* Nothing behind the open sheet can be reached with the keyboard */}
        <div className="app" data-enter={entrance} inert={sheetOpen}>
          <TopBar
            lastUpdate={isDesktop ? latestUpdate : undefined}
            avatarUrl={user.avatar_url}
            userName={user.name}
            color={patchedMembers.find((m) => m.user_id === user.id)?.color}
            onBack={goBack}
            compact={!isDesktop}
            title={isDesktop ? undefined : trip.name}
            titleVisible={page !== 'dashboard' || scrolled.dashboard}
            onAvatar={isDesktop || isTablet ? undefined : () => setPage('profile')}
          />
          {status}
          {isDesktop ? (
            // Everything visible at once, each side scrolls by itself
            <DesktopTripView {...dashboard} settleNotice={settleNotice} user={user} onAvatarChange={handleAvatarChange} />
          ) : (
            <>
              <TabPages
                active={page}
                onScrolled={onScrolled}
                pages={[
                  { page: 'dashboard', content: <DashboardPage {...dashboard} showUpdated /> },
                  ...(isTablet
                    ? [{ page: 'settle' as const, content: <>{settle}{profile}</> }]
                    : [
                        { page: 'settle' as const, content: settle },
                        { page: 'profile' as const, content: profile },
                      ]),
                ]}
              />
              <TabBar active={page} onChange={setPage} onAdd={handleAdd} tabCount={isTablet ? 2 : 3} />
            </>
          )}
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
    </TripTypeProvider>
  );
}
