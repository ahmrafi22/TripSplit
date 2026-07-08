'use client';

import { useState, useEffect } from 'react';
import NumberFlow from '@number-flow/react';
import { Member, Expense } from '@/lib/types';
import { totalSpent } from '@/lib/helpers';
import Avatar from './Avatar';

interface BoardingPassProps {
  tripName: string;
  members: Member[];
  expenses: Expense[];
}

export default function BoardingPass({ tripName, members, expenses }: BoardingPassProps) {
  const spent = totalSpent(expenses);
  const avgExp = members.length > 0 ? Math.round(spent / members.length) : 0;

  // Start from 0 so NumberFlow spins up to the real value on mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const displaySpent = mounted ? Math.round(spent) : 0;

  return (
    <div className="pass-wrap">
      <div className="pass">
        <div className="pass-top">
          <div>
            <div className="eyebrow">Trip to</div>
            <div className="trip-name">{tripName}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="spent-label">Total spent</div>
            <div className="spent-amount">
              <span className="cur">৳</span>
              <NumberFlow
                value={displaySpent}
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
            <div className="stat-label">Expenses</div>
          </div>
          <div className="stat-tile">
            <div className="stat-val">{members.length}</div>
            <div className="stat-label">Travelers</div>
          </div>
          <div className="stat-tile">
            <div className="stat-val">{avgExp.toLocaleString('en-US')}</div>
            <div className="stat-label">Per Person</div>
          </div>
        </div>

        <div className="perforation" />

        <div className="pass-travelers">
          <span className="label">Passengers</span>
          <div className="pass-avatar-stack">
            {members.map((m) => (
              <Avatar key={m.id} member={m} size={28} />
            ))}
          </div>
        </div>

        <div className="pass-footer">
          <span>TRIPSPLIT · BOARDING PASS</span>
        </div>
      </div>
    </div>
  );
}
