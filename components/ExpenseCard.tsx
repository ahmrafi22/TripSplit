'use client';

import { Expense, Member } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { money, relTime } from '@/lib/helpers';
import { MiniAvatar } from './Avatar';
import CategoryIcon from './CategoryIcon';
import { FiEdit2, FiTrash2, FiLoader, FiUserCheck } from 'react-icons/fi';
import { motion, AnimatePresence } from 'framer-motion';

interface ExpenseCardProps {
  expense: Expense;
  members: Member[];
  expanded?: boolean;
  onToggle?: () => void;
  userId?: string;
  onEdit?: (expense: Expense) => void;
  onDelete?: (expense: Expense) => void;
  deleting?: boolean;
}

export default function ExpenseCard({ expense, members, expanded, onToggle, userId, onEdit, onDelete, deleting }: ExpenseCardProps) {
  const cat = CATEGORIES[expense.category] || CATEGORIES.fun;
  const payers = expense.payers
    .map((p) => ({ member: members.find((m) => m.id === p.id), amount: p.amount }))
    .filter((p) => p.member) as { member: Member; amount: number }[];
  const payerNames = payers.map((p) => p.member.name).join(', ');
  const splitMembers = expense.split
    .map((id) => members.find((m) => m.id === id))
    .filter(Boolean) as Member[];

  const isOwner = !userId || expense.created_by === userId;

  return (
    <div className={`exp-card${expanded ? ' exp-card--expanded' : ''}`}>
      <div className="exp-card-main" onClick={onToggle}>
        <div className="exp-dot" style={{ background: cat.color }}>
          <CategoryIcon category={expense.category} size={18} />
        </div>
        <div className="exp-body">
          <div className="exp-top">
            <div className="exp-title">
              {expense.title}
              {isOwner && <span className="you-dot" />}
            </div>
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
            <span className="meta-sep" />
            <span className="exp-time-inline">{relTime(expense.ts)}</span>
          </div>

          <AnimatePresence>
            {expanded && (
              <motion.div
                className="exp-details"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.44, 0, 0.56, 1] }}
              >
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
                {isOwner && (
                  <div className="exp-actions">
                    <button className="exp-action-btn" onClick={(e) => { e.stopPropagation(); onEdit?.(expense); }}>
                      <FiEdit2 size={14} />
                      Edit
                    </button>
                    <button className="exp-action-btn exp-action-btn--delete" onClick={(e) => { e.stopPropagation(); onDelete?.(expense); }} disabled={deleting}>
                      {deleting ? <FiLoader size={14} className="spin" /> : <FiTrash2 size={14} />}
                      Delete
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}