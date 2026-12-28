'use client';

import { Member, Expense } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import {
  money,
  balances,
  computeSettlements,
  spendingByCategory,
  totalSpent,
} from '@/lib/helpers';
import Avatar from './Avatar';
import CategoryIcon from './CategoryIcon';
import EmptyState from './EmptyState';
import { FiArrowRight, FiMinus, FiPlus } from 'react-icons/fi';

interface SettlePageProps {
  members: Member[];
  expenses: Expense[];
  /** Shown above the settlement plan when it may be out of date */
  notice?: string;
}

export default function SettlePage({ members, expenses, notice }: SettlePageProps) {
  const bals = balances(members, expenses);
  const tx = computeSettlements(bals);
  const cats = spendingByCategory(expenses);
  const total = cats.reduce((s, [, a]) => s + a, 0);

  return (
    <>
      {/* Who Paid What table */}
      <div className="settle-table-wrap">
        <div className="settle-table-header">
          <span className="label">Who paid what</span>
        </div>
        <div className="settle-table">
          <div className="settle-colheads">
            <span className="ch-name">Member</span>
            <span className="ch-paid">Paid</span>
            <span className="ch-bal">Balance</span>
          </div>
          {bals.map((b) => {
            const cls =
              b.balance > 0.5 ? 'pos' : b.balance < -0.5 ? 'neg' : 'zero';
            const member = members.find((m) => m.id === b.id);
            if (!member) return null;
            return (
              <div key={b.id} className="settle-row">
                <Avatar member={member} size={30} />
                <div className="s-name">{b.name}</div>
                <div className="s-paid">{money(b.paid)}</div>
                <div className={`s-bal ${cls}`}>
                  <span className="bal-badge">
                    {cls === 'pos' ? (
                      <FiPlus size={10} strokeWidth={3.5} />
                    ) : cls === 'neg' ? (
                      <FiMinus size={10} strokeWidth={3.5} />
                    ) : null}
                    {money(Math.abs(b.balance))}
                  </span>
                </div>
              </div>
            );
          })}
          <div className="settle-row settle-total">
            <div />
            <div className="s-name">Total</div>
            <div className="s-paid">{money(total)}</div>
            <div />
          </div>
        </div>
      </div>

      {/* Settlement Plan */}
      <div className="section-head" style={{ padding: '24px 16px 10px' }}>
        <div className="section-title">Settlement Plan</div>
        <div className="section-sub">
          {tx.length} step{tx.length !== 1 ? 's' : ''}
        </div>
      </div>
      {notice && <p className="settle-notice">{notice}</p>}
      <div className="settle-plan">
        <div className="settle-plan-list">
          {tx.length === 0 ? (
            <EmptyState
              title="Nothing to settle"
              subtitle="Every balance is already even."
            />
          ) : (
            tx.map((t, i) => {
              const from = members.find((m) => m.id === t.from);
              const to = members.find((m) => m.id === t.to);
              if (!from || !to) return null;
              return (
                <div key={i} className="settle-card">
                  <div className="settle-avatars">
                    <Avatar member={from} size={34} />
                    <div className="settle-arrow">
                      <FiArrowRight size={16} />
                    </div>
                    <Avatar member={to} size={34} />
                  </div>
                  <div className="settle-text">
                    <b>{from.name}</b> pays <b>{to.name}</b>
                  </div>
                  <div className="settle-amt">{money(t.amount)}</div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Category Breakdown */}
      <div className="cat-breakdown-wrap">
        <div className="cat-breakdown-header">
          <span className="label">Spending by Category</span>
          <span className="total">{money(totalSpent(expenses))}</span>
        </div>
        <div className="cat-breakdown">
          {cats.map(([key, amt]) => {
            const c = CATEGORIES[key as keyof typeof CATEGORIES];
            if (!c) return null;
            const pct = Math.round((amt / total) * 100);
            return (
              <div key={key} className="cat-bar-row">
                <div className="cat-bar-icon" style={{ background: c.color }}>
                  <CategoryIcon
                    category={key as keyof typeof CATEGORIES}
                    size={14}
                    className="cat-bar-icon-svg"
                  />
                </div>
                <div className="cat-bar-info">
                  <div className="cat-bar-top">
                    <span className="cat-bar-label">{c.label}</span>
                    <span className="cat-bar-amount">{money(amt)}</span>
                  </div>
                  <div className="cat-bar-track">
                    <div
                      className="cat-bar-fill"
                      style={{ width: `${pct}%`, background: c.color }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
