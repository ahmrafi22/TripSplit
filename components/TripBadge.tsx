import type { CSSProperties } from 'react';
import { TRIP_TYPES } from '@/lib/tripTypes';
import { TripType } from '@/lib/types';
import TripTypeIcon from './TripTypeIcon';

/** The coloured icon of a trip in the list. */
export default function TripBadge({ type }: { type: TripType | null }) {
  return (
    <span
      className="trip-badge"
      style={type ? { '--type': TRIP_TYPES[type].color } as CSSProperties : undefined}
      title={type ? TRIP_TYPES[type].label : undefined}
    >
      <TripTypeIcon type={type} size={19} />
    </span>
  );
}
