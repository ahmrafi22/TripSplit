'use client';

import { useCallback, useState } from 'react';
import { Expense, Page } from '@/lib/types';
import { useMounted } from '@/lib/useMounted';
import AddExpenseSheet from '../AddExpenseSheet';
import DashboardPage from '../DashboardPage';
import SettlePage from '../SettlePage';
import TabBar from '../TabBar';
import TopBar from '../TopBar';
import { demoMembers, demoTripName } from './demoTrip';

interface PhoneAppProps {
  expenses: Expense[];
  onChange?: (expenses: Expense[]) => void;
  initialPage?: Page;
  owner?: string;
  className?: string;
}

/** The real app screens inside a phone. Read-only unless `onChange` is given. */
export default function PhoneApp({ expenses, onChange, initialPage = 'dashboard', owner, className = '' }: PhoneAppProps) {
  const mounted = useMounted();
  const [page, setPage] = useState<Page>(initialPage);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const closeSheet = useCallback(() => {
    setSheetOpen(false);
    setEditing(null);
  }, []);

  const save = async (expense: Expense) => {
    onChange?.(editing ? expenses.map((e) => (e.id === expense.id ? expense : e)) : [...expenses, expense]);
    closeSheet();
  };

  return (
    <div className={`ld-phone ${className}`} inert={!onChange} aria-hidden={!onChange || undefined}>
      <div className="ld-phone-screen">
        <div className="ld-phone-inner">
          {mounted && (
            <div className="frame">
              <div className="app">
                <TopBar userName={owner} />
                <div className="scroll">
                  {page === 'dashboard' ? (
                    <DashboardPage
                      tripName={demoTripName}
                      members={demoMembers}
                      expenses={expenses}
                      onAddExpense={() => setSheetOpen(true)}
                      onEditExpense={(e) => { setEditing(e); setSheetOpen(true); }}
                      onDeleteExpense={(e) => onChange?.(expenses.filter((x) => x.id !== e.id))}
                    />
                  ) : (
                    <SettlePage members={demoMembers} expenses={expenses} />
                  )}
                </div>
                <TabBar active={page} onChange={setPage} onAdd={() => setSheetOpen(true)} tabCount={2} />
              </div>
              {onChange && (
                <AddExpenseSheet
                  open={sheetOpen}
                  members={demoMembers}
                  onClose={closeSheet}
                  onSubmit={save}
                  editingExpense={editing}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
