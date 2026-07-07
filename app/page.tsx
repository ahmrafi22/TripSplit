'use client';

import { useState, useCallback } from 'react';
import { Page, Expense, Member } from '@/lib/types';
import { seedTrip, seedMembers, seedExpenses } from '@/lib/data';
import TopBar from '@/components/TopBar';
import TabBar from '@/components/TabBar';
import DashboardPage from '@/components/DashboardPage';
import SettlePage from '@/components/SettlePage';
import AddExpenseSheet from '@/components/AddExpenseSheet';

export default function Home() {
  const [page, setPage] = useState<Page>('dashboard');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [trip] = useState(() => seedTrip());
  const [members] = useState<Member[]>(() => seedMembers());
  const [expenses, setExpenses] = useState<Expense[]>(() => seedExpenses(seedMembers()));

  const handleReset = useCallback(() => {
    if (confirm('Reset to demo data? This clears all current expenses.')) {
      setExpenses(seedExpenses(members));
    }
  }, [members]);

  const handleAddExpense = useCallback((expense: Expense) => {
    setExpenses((prev) => [...prev, expense]);
    setSheetOpen(false);
  }, []);

  return (
    <div className="frame">
      <div className="app">
        <TopBar onReset={handleReset} />

        <div className="scroll">
          {page === 'dashboard' ? (
            <DashboardPage
              tripName={trip.name}
              members={members}
              expenses={expenses}
              onAddExpense={() => setSheetOpen(true)}
            />
          ) : (
            <SettlePage members={members} expenses={expenses} />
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
