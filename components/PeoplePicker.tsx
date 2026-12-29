import { memo } from 'react';
import { FiCheck } from 'react-icons/fi';
import { Member } from '@/lib/types';
import Avatar from './Avatar';

interface PeoplePickerProps {
  members: Member[];
  selected: string[];
  onToggle: (id: string) => void;
  /** Id of the element that says what is being picked */
  labelledBy: string;
}

/** A row of faces to pick from, like in the iPhone's share sheet. Large groups scroll sideways. */
function PeoplePicker({ members, selected, onToggle, labelledBy }: PeoplePickerProps) {
  return (
    <div className="people-grid" role="group" aria-labelledby={labelledBy}>
      {members.map((m) => {
        const active = selected.includes(m.id);
        return (
          <button
            key={m.id}
            type="button"
            className={`person ${active ? 'active' : ''}`}
            aria-pressed={active}
            onClick={() => onToggle(m.id)}
          >
            <span className="person-face">
              <Avatar member={m} size={52} />
              <span className="person-check"><FiCheck size={12} strokeWidth={4} /></span>
            </span>
            <span className="person-name">{m.name}</span>
          </button>
        );
      })}
    </div>
  );
}

// Two rows of faces that have nothing to do with the amount being dragged
export default memo(PeoplePicker);
