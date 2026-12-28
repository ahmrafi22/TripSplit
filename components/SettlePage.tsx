'use client';

import { memo } from 'react';
import { Member, Expense } from '@/lib/types';
import { BalanceTable, CategoryBreakdown, SettlementPlan } from './Settlement';

interface SettlePageProps {
  members: Member[];
  expenses: Expense[];
  userId?: string;
  /** Shown above the settlement plan when it may be out of date */
  notice?: string;
}

function SettlePage({ members, expenses, userId, notice }: SettlePageProps) {
  return (
    <>
      <BalanceTable members={members} expenses={expenses} userId={userId} />
      <SettlementPlan members={members} expenses={expenses} userId={userId} notice={notice} />
      <CategoryBreakdown expenses={expenses} />
    </>
  );
}

export default memo(SettlePage);
