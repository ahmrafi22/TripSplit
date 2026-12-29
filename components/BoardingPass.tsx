'use client';

import { memo, useState, useEffect } from 'react';
import NumberFlow from '@number-flow/react';
import { FiCheck, FiCopy } from 'react-icons/fi';
import { Member, Expense } from '@/lib/types';
import { ask } from '@/lib/dialog';
import { totalSpent } from '@/lib/helpers';
import { TRIP_TYPES } from '@/lib/tripTypes';
import { useCopy } from '@/lib/useCopy';
import { useTripType } from '@/lib/useTripType';
import Avatar from './Avatar';

const MAX_AVATARS = 6;

interface BoardingPassProps {
  tripName: string;
  members: Member[];
  expenses: Expense[];
  /** Invite code to copy, for people who can invite others */
  code?: string;
}

function BoardingPass({ tripName, members, expenses, code }: BoardingPassProps) {
  const { copied, copy } = useCopy();
  const type = useTripType();
  const spent = totalSpent(expenses);
  const avgExp = members.length > 0 ? Math.round(spent / members.length) : 0;
  const shown = members.length > MAX_AVATARS ? members.slice(0, MAX_AVATARS - 1) : members;

  // Start from 0 so NumberFlow spins up to the real value on mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const copyCode = async (text: string) => {
    if (await copy(text)) return;
    void ask({ title: `Your invite code is ${text}`, text: 'This browser doesn’t allow copying, so share it by hand.' });
  };

  return (
    <div className="pass-wrap">
      <div className="pass">
        <div className="pass-top">
          <div>
            <div className="eyebrow">{type ? `${TRIP_TYPES[type].label} trip to` : 'Trip to'}</div>
            <div className="trip-name">{tripName}</div>
          </div>
          <div className="pass-total">
            <div className="spent-label">Total spent</div>
            <div className="spent-amount">
              <span className="cur">৳</span>
              <NumberFlow
                value={mounted ? Math.round(spent) : 0}
                locales="en-US"
                format={{ useGrouping: true }}
                spinTiming={{ duration: 800, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
                opacityTiming={{ duration: 350, easing: 'ease-out' }}
                transformTiming={{ duration: 800, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
              />
            </div>
          </div>
        </div>

        <div className="pass-stats">
          <div className="stat-tile">
            <div className="stat-val">{expenses.length}</div>
            <div className="stat-label">{expenses.length === 1 ? 'Expense' : 'Expenses'}</div>
          </div>
          <div className="stat-tile">
            <div className="stat-val">{members.length}</div>
            <div className="stat-label">{members.length === 1 ? 'Traveler' : 'Travelers'}</div>
          </div>
          <div className="stat-tile">
            <div className="stat-val">{avgExp.toLocaleString('en-US')}</div>
            <div className="stat-label">Per person</div>
          </div>
        </div>

        <div className="perforation" />

        <div className="pass-travelers">
          <div>
            <div className="label">Passengers</div>
            <div className="pass-avatar-stack">
              {shown.map((m) => (
                <Avatar key={m.id} member={m} size={30} />
              ))}
              {members.length > shown.length && (
                <div className="avatar pass-more">+{members.length - shown.length}</div>
              )}
            </div>
          </div>
          {code ? (
            <button className="pass-code" onClick={() => copyCode(code)} aria-label={`Copy invite code ${code}`}>
              <div>
                <span>{copied ? 'Copied' : 'Invite code'}</span>
                <b>{code}</b>
              </div>
              {copied ? <FiCheck size={16} /> : <FiCopy size={16} />}
            </button>
          ) : (
            <span className="pass-footer">Boarding pass</span>
          )}
        </div>
      </div>
    </div>
  );
}

export default memo(BoardingPass);
