'use client';

import { memo, useState } from 'react';
import { FiAlertCircle, FiClock, FiCopy, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { Expense, Member } from '@/lib/types';
import { CATEGORIES } from '@/lib/constants';
import { money, relTime } from '@/lib/helpers';
import { categoryName } from '@/lib/tripTypes';
import { useMinute } from '@/lib/useMinute';
import { useTripType } from '@/lib/useTripType';
import { MiniAvatar } from './Avatar';
import CategoryIcon from './CategoryIcon';
import SwipeRow from './SwipeRow';

interface ExpenseCardProps {
  expense: Expense;
  members: Member[];
  expanded?: boolean;
  onToggle?: (id: string) => void;
  userId?: string;
  onEdit?: (expense: Expense) => void;
  onDelete?: (expense: Expense) => void;
  /** Another expense that may be the same one, added by someone else */
  double?: Expense;
  onKeepBoth?: (expense: Expense, double: Expense) => void;
}

function ExpenseCard({ expense, members, expanded = false, onToggle, ...details }: ExpenseCardProps) {
  useMinute();
  const tripType = useTripType();
  // The details stay until the closing animation is over
  const [showDetails, setShowDetails] = useState(expanded);
  if (expanded && !showDetails) setShowDetails(true);

  const { userId, double, onEdit, onDelete } = details;
  const cat = CATEGORIES[expense.category] || CATEGORIES.fun;
  const payers = expense.payers.flatMap((p) => {
    const member = members.find((m) => m.id === p.id);
    return member ? [{ member, amount: p.amount }] : [];
  });
  const isOwner = !userId || expense.created_by === userId;

  const summary = (
    <button className="exp-card-main" onClick={() => onToggle?.(expense.id)} aria-expanded={expanded}>
      <span className="exp-dot" style={{ background: cat.color }}>
        <CategoryIcon category={expense.category} size={18} />
      </span>
      <span className="exp-body">
        <span className="exp-top">
          <span className="exp-title">
            {expense.title}
            {isOwner && <span className="you-dot" title="Added by you" />}
          </span>
          <span className="exp-amount">{money(expense.amount)}</span>
        </span>
        <span className="exp-meta">
          <span>{categoryName(tripType, expense.category)}</span>
          <span className="meta-sep" />
          <span className="mini-avatars">
            {payers.map((p) => (
              <MiniAvatar key={p.member.id} member={p.member} />
            ))}
          </span>
          <span className="exp-payers">{payers.map((p) => p.member.name).join(', ')}</span>
          <span className="exp-time-inline">{relTime(expense.ts)}</span>
        </span>
        {expense.sync === 'waiting' && (
          <span className="exp-flag exp-flag--waiting"><FiClock size={12} /> Not synced yet</span>
        )}
        {expense.sync === 'refused' && (
          <span className="exp-flag exp-flag--refused"><FiAlertCircle size={12} /> Couldn’t sync</span>
        )}
        {double && (
          <span className="exp-flag"><FiCopy size={12} /> Possible duplicate</span>
        )}
      </span>
    </button>
  );

  return (
    <div className={`exp-card${expanded ? ' exp-card--expanded' : ''}`}>
      {isOwner && onEdit && onDelete ? (
        <SwipeRow
          actions={(
            <>
              <button className="swipe-btn" onClick={() => onEdit(expense)} aria-label={`Edit ${expense.title}`}>
                <FiEdit2 size={18} />
              </button>
              <button className="swipe-btn swipe-btn--delete" onClick={() => onDelete(expense)} aria-label={`Delete ${expense.title}`}>
                <FiTrash2 size={18} />
              </button>
            </>
          )}
        >
          {summary}
        </SwipeRow>
      ) : summary}

      <div className="exp-more" onTransitionEnd={() => { if (!expanded) setShowDetails(false); }}>
        <div>
          {showDetails && <Details expense={expense} members={members} payers={payers} isOwner={isOwner} {...details} />}
        </div>
      </div>
    </div>
  );
}

interface DetailsProps extends Omit<ExpenseCardProps, 'expanded' | 'onToggle'> {
  payers: { member: Member; amount: number }[];
  isOwner: boolean;
}

function Details({ expense, members, payers, isOwner, onEdit, onDelete, double, onKeepBoth }: DetailsProps) {
  const doubleBy = double && members.find((m) => m.user_id && m.user_id === double.created_by)?.name;
  const splitMembers = members.filter((m) => expense.split.includes(m.id));

  return (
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
        <div className="exp-detail-label">
          Split between
          <span>{money(expense.amount / (expense.split.length || 1))} each</span>
        </div>
        <div className="exp-detail-split">
          {splitMembers.map((m) => (
            <div key={m.id} className="exp-detail-chip">
              <MiniAvatar member={m} />
              <span>{m.name}</span>
            </div>
          ))}
        </div>
      </div>
      {expense.sync === 'refused' && (
        <p className="exp-note exp-note--refused">
          {expense.syncError}. Edit it to try again, or delete it. Until then only you can see this change.
        </p>
      )}
      {double && (
        <div className="exp-note">
          {doubleBy ?? 'Someone else'} added “{double.title}” with the same amount and payer.
          If it’s the same expense, one of you can delete yours.
          <button onClick={() => onKeepBoth?.(expense, double)}>Not a duplicate</button>
        </div>
      )}
      {isOwner && (
        <div className="exp-actions">
          <button className="exp-action-btn" onClick={() => onEdit?.(expense)}>
            <FiEdit2 size={14} />
            Edit
          </button>
          <button className="exp-action-btn exp-action-btn--delete" onClick={() => onDelete?.(expense)}>
            <FiTrash2 size={14} />
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

// A long trip has hundreds of these, and opening one must not draw all of them again
export default memo(ExpenseCard);
