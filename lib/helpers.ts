import { AV_COLORS } from './constants';
import { Balance, DayGroup, Expense, Member, Settlement } from './types';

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

/** Everyone keeps the same colour in every trip and in the header. */
export function avatarColor(userId: string): string {
  const sum = userId.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
  return AV_COLORS[sum % AV_COLORS.length];
}

// Two pairs of avatar colours can't be told apart at a small size
const LOOKS_LIKE: Record<string, string> = { '#FF8A5B': '#FF6B4A', '#5AA8FF': '#4C9AFF' };
const look = (color: string) => LOOKS_LIKE[color] ?? color;

/** Two people on a trip can have been given the same colour; the later one gets a free one here. */
export function withDistinctColors(members: Member[]): Member[] {
  const firstWith = new Map<string, Member>();
  for (const m of members) if (!firstWith.has(look(m.color))) firstWith.set(look(m.color), m);
  const free = AV_COLORS.filter((color) => look(color) === color && !firstWith.has(color));

  return members.map((m) =>
    firstWith.get(look(m.color)) === m || free.length === 0 ? m : { ...m, color: free.shift()! }
  );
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

/** Expenses per day, in the order they come in. */
export function groupByDay(expenses: Expense[]): DayGroup[] {
  const groups: DayGroup[] = [];
  let day: DayGroup | undefined;
  for (const e of expenses) {
    const label = dayGroupLabel(e.ts);
    if (label !== day?.label) {
      day = { label, total: 0, items: [] };
      groups.push(day);
    }
    day.total += e.amount;
    day.items.push(e);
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
