'use client';

import { memo, startTransition, useCallback, useEffect, useMemo, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { Member, Expense } from '@/lib/types';
import { groupByDay, money } from '@/lib/helpers';
import BoardingPass from './BoardingPass';
import ExpenseCard from './ExpenseCard';
import EmptyState from './EmptyState';

export interface DashboardPageProps {
  tripName: string;
  /** Invite code, shown on the boarding pass */
  tripCode?: string;
  members: Member[];
  expenses: Expense[];
  onAddExpense: () => void;
  userId?: string;
  onEditExpense?: (expense: Expense) => void;
  onDeleteExpense?: (expense: Expense) => void;
  doubles?: Map<string, Expense>;
  onKeepBoth?: (expense: Expense, double: Expense) => void;
}

/** More than fits on any screen, days included */
const FIRST = 24;

/** The boarding pass and the timeline of expenses. */
function DashboardPage({
  tripName,
  tripCode,
  members,
  expenses,
  onAddExpense,
  userId,
  onEditExpense,
  onDeleteExpense,
  doubles,
  onKeepBoth,
}: DashboardPageProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const toggle = useCallback((id: string) => setExpandedId((open) => (open === id ? null : id)), []);
  const timeline = useMemo(
    () => groupByDay([...expenses].sort((a, b) => b.ts - a.ts)),
    [expenses]
  );

  // Shows the start of a long trip right away and draws the rest without blocking taps
  const [showAll, setShowAll] = useState(false);
  useEffect(() => startTransition(() => setShowAll(true)), []);

  return (
    <>
      <BoardingPass tripName={tripName} members={members} expenses={expenses} code={tripCode} />

      <div className="section-head section-head--sticky">
        <div>
          <h2 className="section-title">Trip Activity</h2>
          <div className="section-sub">{expenses.length} recorded</div>
        </div>
        <button className="fab-inline" onClick={onAddExpense} aria-label="Add expense">
          <FiPlus size={22} strokeWidth={2.5} />
          <span className="fab-label">Add expense</span>
        </button>
      </div>

      {expenses.length === 0 ? (
        <EmptyState
          title="No expenses yet"
          subtitle={tripCode && members.length === 1
            ? 'Share the invite code above with your group, then add the first expense.'
            : 'Tap + to record your first shared expense.'}
        />
      ) : (
        <div className="timeline-wrap">
          <div className="timeline-line" />
          {(showAll ? timeline : timeline.slice(0, FIRST)).map((item) =>
            item.type === 'day' ? (
              <div key={item.label} className="timeline-day">
                {item.label}
                <span>{money(item.total)}</span>
              </div>
            ) : (
              <ExpenseCard
                key={item.data.id}
                expense={item.data}
                members={members}
                expanded={expandedId === item.data.id}
                onToggle={toggle}
                userId={userId}
                onEdit={onEditExpense}
                onDelete={onDeleteExpense}
                double={doubles?.get(item.data.id)}
                onKeepBoth={onKeepBoth}
              />
            )
          )}
        </div>
      )}
    </>
  );
}

export default memo(DashboardPage);
