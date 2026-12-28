import { Balance, Expense, Member, Settlement, TimelineItem } from './types';

export function money(n: number): string {
  const r = Math.round(n);
  return '৳' + r.toLocaleString('en-US');
}

export function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

export function dayGroupLabel(ts: number): string {
  const now = new Date();
  const date = new Date(ts);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  // Rounded because days are 23 or 25 hours long around DST changes
  const diff = Math.round((today.getTime() - d.getTime()) / 86400000);
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7)
    return date.toLocaleDateString('en-US', { weekday: 'long' });
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function groupByDay(expenses: Expense[]): TimelineItem[] {
  const groups: TimelineItem[] = [];
  let currentDay: string | null = null;
  for (const e of expenses) {
    const day = dayGroupLabel(e.ts);
    if (day !== currentDay) {
      groups.push({ type: 'day', label: day });
      currentDay = day;
    }
    groups.push({ type: 'expense', data: e });
  }
  return groups;
}

export function relTime(ts: number): string {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return m + 'm ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + 'h ago';
  const d = Math.floor(h / 24);
  if (d === 1) return 'Yesterday';
  return d + 'd ago';
}

export function totalSpent(expenses: Expense[]): number {
  return expenses.reduce((s, e) => s + e.amount, 0);
}

export function balances(members: Member[], expenses: Expense[]): Balance[] {
  const map: Record<string, Balance> = {};
  members.forEach((m) => {
    map[m.id] = { id: m.id, name: m.name, color: m.color, paid: 0, share: 0, balance: 0 };
  });
  expenses.forEach((e) => {
    e.payers.forEach((p) => {
      if (map[p.id]) map[p.id].paid += p.amount;
    });
    const per = e.amount / e.split.length;
    e.split.forEach((id) => {
      if (map[id]) map[id].share += per;
    });
  });
  return Object.values(map).map((x) => ({ ...x, balance: x.paid - x.share }));
}

export function spendingByCategory(expenses: Expense[]): [string, number][] {
  const map: Record<string, number> = {};
  expenses.forEach((e) => {
    if (!map[e.category]) map[e.category] = 0;
    map[e.category] += e.amount;
  });
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
}

export function computeSettlements(bals: Balance[]): Settlement[] {
  const creditors = bals
    .filter((b) => b.balance > 0.5)
    .map((b) => ({ ...b }))
    .sort((a, b) => b.balance - a.balance);
  const debtors = bals
    .filter((b) => b.balance < -0.5)
    .map((b) => ({ ...b }))
    .sort((a, b) => a.balance - b.balance);
  const tx: Settlement[] = [];
  let i = 0,
    j = 0;
  while (i < debtors.length && j < creditors.length) {
    const d = debtors[i],
      c = creditors[j];
    const amt = Math.min(-d.balance, c.balance);
    tx.push({ from: d.id, to: c.id, amount: amt });
    d.balance += amt;
    c.balance -= amt;
    if (Math.abs(d.balance) < 0.5) i++;
    if (Math.abs(c.balance) < 0.5) j++;
  }
  return tx;
}
