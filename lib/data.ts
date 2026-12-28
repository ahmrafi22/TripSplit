import { Member, Expense, Trip, ExpenseForm } from './types';
import { AV_COLORS } from './constants';

export function seedMembers(): Member[] {
  return [
    { id: 'm1', name: 'Aisha', color: AV_COLORS[0] },
    { id: 'm2', name: 'Rafi', color: AV_COLORS[1] },
    { id: 'm3', name: 'Nadia', color: AV_COLORS[2] },
    { id: 'm4', name: 'Tanvir', color: AV_COLORS[3] },
  ];
}

export function seedExpenses(members: Member[]): Expense[] {
  const now = Date.now();
  const hr = 3600000;
  const allIds = members.map((m) => m.id);
  return [
    {
      id: 'e1', title: 'Beach-side Breakfast', category: 'food', amount: 800,
      ts: now - 25 * 60000, payers: [{ id: 'm1', amount: 800 }], split: allIds,
    },
    {
      id: 'e2', title: 'CNG to Rickibibi Falls', category: 'transport', amount: 400,
      ts: now - 2 * hr, payers: [{ id: 'm2', amount: 200 }, { id: 'm3', amount: 200 }], split: ['m2', 'm3'],
    },
    {
      id: 'e3', title: 'Hillview Resort — 2 nights', category: 'hotel', amount: 6000,
      ts: now - 20 * hr, payers: [{ id: 'm4', amount: 6000 }], split: allIds,
    },
    {
      id: 'e4', title: 'Tea Garden Entry Tickets', category: 'fun', amount: 1200,
      ts: now - 26 * hr, payers: [{ id: 'm1', amount: 1200 }], split: allIds,
    },
    {
      id: 'e5', title: 'Souvenirs & Local Handicrafts', category: 'shopping', amount: 2500,
      ts: now - 30 * hr, payers: [{ id: 'm3', amount: 2500 }], split: ['m1', 'm3'],
    },
    {
      id: 'e6', title: 'Boat Ride on the River', category: 'fun', amount: 1500,
      ts: now - 4 * hr, payers: [{ id: 'm2', amount: 1500 }], split: allIds,
    },
    {
      id: 'e7', title: 'Dinner at Panshi Restaurant', category: 'food', amount: 3200,
      ts: now - 6 * hr, payers: [{ id: 'm1', amount: 1600 }, { id: 'm4', amount: 1600 }], split: allIds,
    },
    {
      id: 'e8', title: 'Shared CNG to Airport', category: 'transport', amount: 350,
      ts: now - 8 * hr, payers: [{ id: 'm3', amount: 350 }], split: ['m1', 'm2', 'm3'],
    },
    {
      id: 'e9', title: 'Jaflong Day Trip Guide', category: 'fun', amount: 1800,
      ts: now - 10 * hr, payers: [{ id: 'm4', amount: 1800 }], split: ['m2', 'm3', 'm4'],
    },
    {
      id: 'e10', title: 'Handicraft Gifts', category: 'shopping', amount: 4200,
      ts: now - 14 * hr, payers: [{ id: 'm1', amount: 4200 }], split: ['m1', 'm2'],
    },
    {
      id: 'e11', title: 'Street Food Feast', category: 'food', amount: 950,
      ts: now - 18 * hr, payers: [{ id: 'm2', amount: 950 }], split: ['m1', 'm2', 'm4'],
    },
    {
      id: 'e12', title: 'Hotel Extension Night', category: 'hotel', amount: 2800,
      ts: now - 22 * hr, payers: [{ id: 'm3', amount: 1400 }, { id: 'm4', amount: 1400 }], split: allIds,
    },
  ];
}

export function seedTrip(): Trip {
  return { name: 'Sylhet Weekend Getaway' };
}

export function newForm(members: Member[], userId?: string): ExpenseForm {
  const payer = members.find((m) => userId && m.user_id === userId) ?? members[0];
  return {
    title: '',
    amount: '',
    category: 'food',
    payerIds: payer ? [payer.id] : [],
    payerAmounts: {},
    splitIds: members.map((m) => m.id),
  };
}
