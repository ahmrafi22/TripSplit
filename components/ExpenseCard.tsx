'use client';

import { Expense, Member } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { money, relTime } from '@/lib/helpers';
import { MiniAvatar } from './Avatar';
import CategoryIcon from './CategoryIcon';

interface ExpenseCardProps {
  expense: Expense;
  members: Member[];
}

export default function ExpenseCard({ expense, members }: ExpenseCardProps) {
  const cat = CATEGORIES[expense.category] || CATEGORIES.fun;
  const payers = expense.payers
    .map((p) => members.find((m) => m.id === p.id))
    .filter(Boolean) as Member[];
  const payerNames = payers.map((p) => p.name).join(', ');

  return (
    <div className="exp-card">
      <div className="exp-dot" style={{ background: cat.color }}>
        <CategoryIcon category={expense.category} size={18} />
      </div>
      <div className="exp-body">
        <div className="exp-top">
          <div className="exp-title">{expense.title}</div>
          <div className="exp-amount">{money(expense.amount)}</div>
        </div>
        <div className="exp-meta">
          <span className="cat-label">{cat.label}</span>
          <span className="meta-sep" />
          <div className="mini-avatars">
            {payers.map((p) => (
              <MiniAvatar key={p.id} member={p} />
            ))}
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--ink-soft)',
                marginLeft: 2,
              }}
            >
              {payerNames}
            </span>
          </div>
        </div>
        <div className="exp-time">{relTime(expense.ts)}</div>
      </div>
    </div>
  );
}
