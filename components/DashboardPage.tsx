'use client';

import { memo, startTransition, useCallback, useEffect, useMemo, useState } from 'react';
import { FiPlus } from 'react-icons/fi';
import { Member, Expense } from '@/lib/types';
import { groupByDay, money, relTime } from '@/lib/helpers';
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
  /** Says when the last expense was, where the bar has no room for it */
  showUpdated?: boolean;
}

/** Days with at least this many expenses are more than fits on any screen */
const FIRST = 20;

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
  showUpdated,
}: DashboardPageProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const toggle = useCallback((id: string) => setExpandedId((open) => (open === id ? null : id)), []);

  // Shows the start of a long trip right away and draws the rest without blocking taps
  const [showAll, setShowAll] = useState(false);
  useEffect(() => startTransition(() => setShowAll(true)), []);

  const days = useMemo(() => {
    const newestFirst = [...expenses].sort((a, b) => b.ts - a.ts);
    const all = groupByDay(newestFirst);
    if (showAll) return all;
    const first = groupByDay(newestFirst.slice(0, FIRST));
    // The last of these days may be cut short, but its total must not be
    return first.map((day, i) => ({ ...day, total: all[i].total }));
  }, [expenses, showAll]);

  return (
    <>
      <BoardingPass tripName={tripName} members={members} expenses={expenses} code={tripCode} />

      <div className="section-head section-head--activity">
        <div>
          <h2 className="section-title">Trip Activity</h2>
          <div className="section-sub">
            {expenses.length} recorded
            {showUpdated && expenses.length > 0 && ` · Updated ${relTime(Math.max(...expenses.map((e) => e.ts))).toLowerCase()}`}
          </div>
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
          {days.map(({ label, total, items }) => (
            <section key={label} className="timeline-group">
              <h3 className="timeline-day">
                {label}
                <span>{money(total)}</span>
              </h3>
              {items.map((expense) => (
                <ExpenseCard
                  key={expense.id}
                  expense={expense}
                  members={members}
                  expanded={expandedId === expense.id}
                  onToggle={toggle}
                  userId={userId}
                  onEdit={onEditExpense}
                  onDelete={onDeleteExpense}
                  double={doubles?.get(expense.id)}
                  onKeepBoth={onKeepBoth}
                />
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

export default memo(DashboardPage);
