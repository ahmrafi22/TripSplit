import type { Expense, Member, TripRow } from '../types';

/** A change waiting to be sent. There is at most one per expense: later changes replace it. */
export interface PendingChange {
  /** The expense's id, made on the device, so sending it twice can't create two */
  id: string;
  tripId: string;
  userId: string;
  kind: 'save' | 'delete';
  /** True when the server may not know this expense yet */
  isNew: boolean;
  /** True once a send has started: from then on the server may have it */
  sent?: boolean;
  expense: Expense;
  /** Also tells two versions of the same change apart, so it always increases */
  editedAt: number;
  /** Why the server refused it. Refused changes wait for the user. */
  error?: string;
}

/** A trip as last loaded from the server, kept on the device for offline use. */
export interface SavedTrip {
  trip: TripRow;
  members: Member[];
  expenses: Expense[];
  savedAt: number;
}

export type SyncStatus =
  /** Stored (or deleted) on the server */
  | 'done'
  /** The expense was deleted on another device, so the edit was dropped */
  | 'gone'
  /** A newer edit from another device was kept instead */
  | 'stale'
  /** Not allowed or not valid; sending it again would not help */
  | 'refused'
  /** A temporary problem; send it again later */
  | 'retry';

export interface SyncResult {
  id: string;
  status: SyncStatus;
  error?: string;
}

/** Body of POST /api/sync */
export interface SyncRequest {
  /** Changes are refused if someone else is signed in by the time they are sent */
  userId: string;
  /** The device's clock, to correct times from devices whose clock is wrong */
  sentAt: number;
  changes: Omit<PendingChange, 'userId' | 'sent' | 'error'>[];
}
