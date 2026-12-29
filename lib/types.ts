export interface Member {
  id: string;
  user_id?: string;
  name: string;
  color: string;
  avatar_url?: string | null;
}

export interface Payer {
  id: string;
  amount: number;
}

export interface Expense {
  id: string;
  title: string;
  category: CategoryKey;
  amount: number;
  ts: number;
  payers: Payer[];
  split: string[];
  created_by?: string;
  /** Set while a change made on this device has not reached the server */
  sync?: 'waiting' | 'refused';
  syncError?: string;
}

export interface Trip {
  name: string;
}

export type CategoryKey = 'food' | 'transport' | 'hotel' | 'shopping' | 'fun';

export type TripType =
  | 'sea' | 'hills' | 'mountain' | 'haor' | 'forest' | 'tea' | 'heritage' | 'village' | 'city';

export interface CategoryInfo {
  label: string;
  color: string;
  bg: string;
}

export type Page = 'dashboard' | 'settle' | 'profile';

export interface ExpenseForm {
  title: string;
  amount: string;
  category: CategoryKey;
  payerIds: string[];
  payerAmounts: Record<string, string>;
  splitIds: string[];
}

export interface Balance {
  id: string;
  name: string;
  color: string;
  paid: number;
  share: number;
  balance: number;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

export interface DayGroup {
  label: string;
  total: number;
  items: Expense[];
}

export interface DBUser {
  id: string;
  email: string;
  name: string;
}

export interface TripRow {
  id: string;
  name: string;
  code: string;
  created_by: string;
  created_at: string;
  /** Empty for older trips and for trips that fit none of the types */
  type?: TripType | null;
  member_count?: number;
}
