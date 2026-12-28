import { seedExpenses, seedMembers, seedTrip } from '@/lib/data';
import { balances, computeSettlements } from '@/lib/helpers';
import { Expense, Member } from '@/lib/types';

/** The sample trip shown across the landing page. Every figure is worked out by the app's own code. */
export const demoTripName = seedTrip().name;
export const demoMembers = seedMembers();
export const demoExpenses = seedExpenses(demoMembers);
export const demoBalances = balances(demoMembers, demoExpenses);
export const demoSettlements = computeSettlements(demoBalances);

export function memberById(id: string): Member {
  return demoMembers.find((m) => m.id === id) ?? demoMembers[0];
}

export function expenseById(id: string): Expense {
  return demoExpenses.find((e) => e.id === id) ?? demoExpenses[0];
}
