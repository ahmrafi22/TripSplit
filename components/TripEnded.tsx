'use client';

import { FiAlertCircle } from 'react-icons/fi';
import type { PendingChange } from '@/lib/offline/types';
import { ask } from '@/lib/dialog';
import { discardChanges } from '@/lib/offline/sync';

/** Shown on a trip that no longer exists for this user but still has unsent changes. */
export default function TripEnded({ tripId, changes }: { tripId: string; changes: PendingChange[] }) {
  const n = changes.length;

  const handleDiscard = async () => {
    const sure = await ask({
      title: 'Remove this trip?',
      text: `The trip and ${n === 1 ? 'your unsent change' : `your ${n} unsent changes`} will be removed from this device.`,
      confirm: 'Remove',
    });
    if (sure) void discardChanges(tripId);
  };

  return (
    <div className="trip-ended" role="alert">
      <FiAlertCircle />
      <span>
        This trip was deleted, or you’re no longer in it. {n === 1 ? '1 change' : `${n} changes`} you
        made offline can’t be added and {n === 1 ? 'is' : 'are'} only on this device.
      </span>
      <button onClick={handleDiscard}>Remove</button>
    </div>
  );
}
