'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Page, Expense, Member } from '@/lib/types';
import { seedTrip, seedMembers, seedExpenses } from '@/lib/data';
import { createClient } from '@/backend/lib/supabase/client';
import TopBar from '@/components/TopBar';
import TabBar from '@/components/TabBar';
import TabPages from '@/components/TabPages';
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

  const handleSheetClose = useCallback(() => {
    setSheetOpen(false);
    setEditingExpense(null);
  }, []);

  if (loading) {
    return (
      <div className="frame">
        <div className="app">
          <div className="auth-loading"><RandomLetterSwap label="Loading…" /></div>
        </div>
      </div>
    );
  }

  return (
    <div className="frame">
      <div className="app">
        <TopBar avatarUrl={user?.avatar_url} userName={user?.name} />

        <TabPages
          active={page}
          pages={[
            {
              page: 'dashboard',
              content: (
                <DashboardPage
                  tripName={trip.name}
                  members={members}
                  expenses={expenses}
                  onAddExpense={() => setSheetOpen(true)}
                  onEditExpense={handleEditExpense}
                  onDeleteExpense={handleDeleteExpense}
                />
              ),
            },
            { page: 'settle', content: <SettlePage members={members} expenses={expenses} /> },
            {
              page: 'profile',
              content: (
                <ProfilePage
                  expenses={expenses}
                  user={user!}
                  onAvatarChange={(url) => setUser((u) => u ? { ...u, avatar_url: url } : u)}
                />
              ),
            },
          ]}
        />

        <TabBar active={page} onChange={setPage} onAdd={() => setSheetOpen(true)} />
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
