'use client';

import { useState, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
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
  const [sheetOpen, setSheetOpen] = useState(false);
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

        <div className="scroll">
          {page === 'dashboard' ? (
            <DashboardPage
              tripName={trip.name}
              members={members}
              expenses={expenses}
              onAddExpense={() => setSheetOpen(true)}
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
        </div>

        <TabBar active={page} onChange={setPage} />
      </div>

      <AddExpenseSheet
        open={sheetOpen}
        members={members}
        onClose={() => setSheetOpen(false)}
        onSubmit={handleAddExpense}
      />
    </div>
  );
}
