'use client';

import { useState, useCallback, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Page, Expense, Member } from '@/lib/types';
import { seedTrip, seedMembers, seedExpenses } from '@/lib/data';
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

export default function AppPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState<Page>('dashboard');
  const [direction, setDirection] = useState(0);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [trip] = useState(() => seedTrip());
  const [members] = useState<Member[]>(() => seedMembers());
  const [expenses, setExpenses] = useState<Expense[]>(() => seedExpenses(seedMembers()));

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) {
        router.replace('/join');
      } else {
        setUser({
          id: data.user.id,
          email: data.user.email ?? '',
          name: data.user.user_metadata?.name ?? '',
          avatar_url: data.user.user_metadata?.avatar_url ?? null,
        });
        setLoading(false);
      }
    });
  }, [router]);

  const handleAddExpense = useCallback(async (expense: Expense) => {
    setExpenses((prev) => [...prev, expense]);
    setSheetOpen(false);
    setEditingExpense(null);
  }, []);

  const handleUpdateExpense = useCallback(async (expense: Expense) => {
    setExpenses((prev) => prev.map((e) => e.id === expense.id ? expense : e));
    setSheetOpen(false);
    setEditingExpense(null);
  }, []);

  const handleDeleteExpense = useCallback(async (expense: Expense) => {
    setExpenses((prev) => prev.filter((e) => e.id !== expense.id));
  }, []);

  const handleEditExpense = useCallback((expense: Expense) => {
    setEditingExpense(expense);
    setSheetOpen(true);
  }, []);

  const pageOrder: Page[] = useMemo(() => ['dashboard', 'settle', 'profile'], []);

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

  if (loading) {
    return (
      <div className="frame">
        <div className="app">
          <div className="auth-loading"><RandomLetterSwap label="Loading…" fontSize={28} /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="frame">
      <div className="app">
        <TopBar avatarUrl={user?.avatar_url} userName={user?.name} />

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
                  members={members}
                  expenses={expenses}
                  onAddExpense={() => setSheetOpen(true)}
                  onEditExpense={handleEditExpense}
                  onDeleteExpense={handleDeleteExpense}
                />
              ) : page === 'settle' ? (
                <SettlePage members={members} expenses={expenses} />
              ) : (
                <ProfilePage
                  members={members}
                  expenses={expenses}
                  user={user!}
                  onAvatarChange={(url) => setUser((u) => u ? { ...u, avatar_url: url } : u)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <TabBar active={page} onChange={handlePageChange} />
      </div>

      <AddExpenseSheet
        open={sheetOpen}
        members={members}
        onClose={handleSheetClose}
        onSubmit={editingExpense ? handleUpdateExpense : handleAddExpense}
        editingExpense={editingExpense}
      />
    </div>
  );
}