'use client';

import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { Member, Expense } from '@/lib/types';
import { createClient } from '@/backend/lib/supabase/client';
import BoardingPass from './BoardingPass';
import ExpenseCard from './ExpenseCard';
import EmptyState from './EmptyState';
import Avatar from './Avatar';
import CategoryIcon from './CategoryIcon';
import {
  money,
  balances,
  computeSettlements,
  spendingByCategory,
  totalSpent,
  groupByDay,
} from '@/lib/helpers';
import { CATEGORIES } from '@/lib/constants';
import { FiPlus, FiArrowRight, FiMinus, FiEdit2, FiLoader, FiLogOut } from 'react-icons/fi';

interface DesktopTripViewProps {
  tripName: string;
  members: Member[];
  expenses: Expense[];
  onAddExpense: () => void;
  userId?: string;
  onEditExpense?: (expense: Expense) => void;
  onDeleteExpense?: (expense: Expense) => void;
  deletingId?: string | null;
  user?: { id: string; email: string; name: string; avatar_url: string | null } | null;
  onAvatarChange?: (url: string) => void;
}

export default function DesktopTripView({
  tripName,
  members,
  expenses,
  onAddExpense,
  userId,
  onEditExpense,
  onDeleteExpense,
  deletingId,
  user,
  onAvatarChange,
}: DesktopTripViewProps) {
  const router = useRouter();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const sorted = [...expenses].sort((a, b) => b.ts - a.ts);
  const timeline = groupByDay(sorted);

  const bals = balances(members, expenses);
  const tx = computeSettlements(bals);
  const cats = spendingByCategory(expenses);
  const total = cats.reduce((s, [, a]) => s + a, 0);

  const initials = user?.name
    ? user.name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2)
    : '??';

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    const supabase = createClient();
    const ext = file.name.split('.').pop() ?? 'png';
    const path = `${user.id}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true });
    if (uploadError) {
      alert('Upload failed: ' + uploadError.message);
      setUploading(false);
      return;
    }
    const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(path);
    const publicUrl = urlData.publicUrl;
    await fetch('/api/auth/update-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar_url: publicUrl }),
    });
    onAvatarChange?.(publicUrl);
    setUploading(false);
  };

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/join');
  };

  return (
    <>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={handleUpload} />
      <div className="desktop-content">
        {/* ─── Left Column: Dashboard (scrollable) ─── */}
        <div className="col-main">
          <BoardingPass tripName={tripName} members={members} expenses={expenses} />

          <div className="section-head">
            <div>
              <div className="section-title">Trip Activity</div>
              <div className="section-sub" style={{ marginTop: 2 }}>
                {expenses.length} recorded
              </div>
            </div>
            <button className="fab-inline" onClick={onAddExpense}>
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
                    deleting={deletingId === item.data.id}
                  />
                )
              )
            )}
          </div>
        </div>

        {/* ─── Right Column: Settle + Profile (fixed/sticky) ─── */}
        <div className="col-side">
          {/* Who Paid What */}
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
                const cls = b.balance > 0.5 ? 'pos' : b.balance < -0.5 ? 'neg' : 'zero';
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
                <div className="s-paid">{money(totalSpent(expenses))}</div>
                <div />
              </div>
            </div>
          </div>

          {/* Settlement Plan */}
          <div>
            <div className="section-head" style={{ padding: '4px 0 10px' }}>
              <div className="section-title">Settlement Plan</div>
              <div className="section-sub">
                {tx.length} step{tx.length !== 1 ? 's' : ''}
              </div>
            </div>
            <div className="settle-plan" style={{ padding: 0 }}>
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
                      <CategoryIcon category={key as keyof typeof CATEGORIES} size={14} />
                    </div>
                    <div className="cat-bar-info">
                      <div className="cat-bar-top">
                        <span className="cat-bar-label">{c.label}</span>
                        <span className="cat-bar-amount">{money(amt)}</span>
                      </div>
                      <div className="cat-bar-track">
                        <div className="cat-bar-fill" style={{ width: `${pct}%`, background: c.color }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Profile section (compact) */}
          {user && (
            <div className="profile-section-card">
              <div className="profile-card-row">
                <div className="profile-card-avatar">
                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt="" className="profile-card-img" />
                  ) : (
                    <span>{initials}</span>
                  )}
                </div>
                <div className="profile-card-info">
                  <div className="profile-card-name">{user.name || 'User'}</div>
                  <div className="profile-card-email">{user.email}</div>
                </div>
              </div>
              <button
                className="profile-card-edit-btn"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
              >
                {uploading ? (
                  <FiLoader size={14} className="spin" />
                ) : (
                  <FiEdit2 size={14} />
                )}
                {uploading ? 'Uploading…' : 'Edit Profile'}
              </button>
              <button className="profile-card-logout-btn" onClick={handleLogout}>
                <FiLogOut size={14} />
                Log Out
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
