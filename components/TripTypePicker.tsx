import type { CSSProperties } from 'react';
import { TRIP_TYPES } from '@/lib/tripTypes';
import { TripType } from '@/lib/types';
import TripTypeIcon from './TripTypeIcon';

interface TripTypePickerProps {
  /** Null for a trip that fits none of the types */
  selected: TripType | null;
  onSelect: (type: TripType | null) => void;
}

const CHOICES = [...(Object.keys(TRIP_TYPES) as TripType[]), null];

export default function TripTypePicker({ selected, onSelect }: TripTypePickerProps) {
  return (
    <fieldset className="type-picker">
      <legend>What kind of trip?</legend>
      <div className="type-grid">
        {CHOICES.map((type) => (
          <label
            key={type ?? 'other'}
            className="type-chip"
            style={type ? { '--type': TRIP_TYPES[type].color } as CSSProperties : undefined}
          >
            <input
              type="radio"
              name="trip-type"
              className="sr-only"
              checked={selected === type}
              onChange={() => onSelect(type)}
            />
            <span><TripTypeIcon type={type} size={20} /></span>
            {type ? TRIP_TYPES[type].label : 'Other'}
          </label>
        ))}
      </div>
      <p className="type-places" aria-live="polite">
        {selected ? TRIP_TYPES[selected].places : 'Expense ideas will match what you pick.'}
      </p>
    </fieldset>
  );
}
