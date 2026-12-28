'use client';

import { useState } from 'react';
import { Member, Expense } from '@/lib/types';
import { groupByDay } from '@/lib/helpers';
import { FiPlus } from 'react-icons/fi';
import BoardingPass from './BoardingPass';
import ExpenseCard from './ExpenseCard';
import EmptyState from './EmptyState';

interface DashboardPageProps {
  tripName: string;
  members: Member[];
  expenses: Expense[];
  onAddExpense: () => void;
  userId?: string;
  onEditExpense?: (expense: Expense) => void;
  onDeleteExpense?: (expense: Expense) => void;
  doubles?: Map<string, Expense>;
  onKeepBoth?: (expense: Expense, double: Expense) => void;
}

export default function DashboardPage({
  tripName,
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
  const sorted = [...expenses].sort((a, b) => b.ts - a.ts);
  const timeline = groupByDay(sorted);

  return (
    <>
      <BoardingPass tripName={tripName} members={members} expenses={expenses} />

      <div className="section-head">
        <div>
          <div className="section-title">Trip Activity</div>
          <div className="section-sub" style={{ marginTop: 2 }}>
            {expenses.length} recorded
          </div>
        </div>
        <button className="fab-inline" onClick={onAddExpense} aria-label="Add expense">
          <FiPlus size={22} strokeWidth={2.5} color="#fff" />
        </button>
      </div>

      <div className="timeline-wrap">
        <div className="timeline-line" />
        {sorted.length === 0 ? (
          <EmptyState
            title="No expenses yet"
            subtitle="Tap + to record your first shared expense."
          />
        ) : (
          timeline.map((item, i) =>
            item.type === 'day' ? (
              <div key={`day-${i}`} className="timeline-day">
                {item.label}
              </div>
            ) : (
              <ExpenseCard
                key={item.data.id}
                expense={item.data}
                members={members}
                expanded={expandedId === item.data.id}
                onToggle={() => setExpandedId(expandedId === item.data.id ? null : item.data.id)}
                userId={userId}
                onEdit={onEditExpense}
                onDelete={onDeleteExpense}
                double={doubles?.get(item.data.id)}
                onKeepBoth={onKeepBoth}
              />
            )
          )
        )}
      </div>
    </>
  );
}
