'use client';

import { Expense, Member } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { money, relTime } from '@/lib/helpers';
import { MiniAvatar } from './Avatar';
import CategoryIcon from './CategoryIcon';

interface ExpenseCardProps {
  expense: Expense;
  members: Member[];
  expanded?: boolean;
  onToggle?: () => void;
}

export default function ExpenseCard({ expense, members, expanded, onToggle }: ExpenseCardProps) {
  const cat = CATEGORIES[expense.category] || CATEGORIES.fun;
  const payers = expense.payers
    .map((p) => ({ member: members.find((m) => m.id === p.id), amount: p.amount }))
    .filter((p) => p.member) as { member: Member; amount: number }[];
  const payerNames = payers.map((p) => p.member.name).join(', ');
  const splitMembers = expense.split
    .map((id) => members.find((m) => m.id === id))
    .filter(Boolean) as Member[];

  return (
    <div className={`exp-card${expanded ? ' exp-card--expanded' : ''}`} onClick={onToggle}>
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
              <MiniAvatar key={p.member.id} member={p.member} />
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

        {expanded && (
          <div className="exp-details">
            <div className="exp-detail-section">
              <div className="exp-detail-label">Paid by</div>
              {payers.map((p) => (
                <div key={p.member.id} className="exp-detail-row">
                  <div className="exp-detail-person">
                    <MiniAvatar member={p.member} />
                    <span>{p.member.name}</span>
                  </div>
                  <span className="exp-detail-amount">{money(p.amount)}</span>
                </div>
              ))}
            </div>
            <div className="exp-detail-section">
              <div className="exp-detail-label">Split between</div>
              <div className="exp-detail-split">
                {splitMembers.map((m) => (
                  <div key={m.id} className="exp-detail-chip">
                    <MiniAvatar member={m} />
                    <span>{m.name}</span>
                  </div>
                ))}
                <span className="exp-detail-per-person">
                  {money(expense.amount / splitMembers.length)} each
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
