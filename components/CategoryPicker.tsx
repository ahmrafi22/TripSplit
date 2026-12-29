import { memo, type CSSProperties } from 'react';
import { CATEGORIES } from '@/lib/constants';
import { CategoryInfo, CategoryKey } from '@/lib/types';
import CategoryIcon from './CategoryIcon';

interface CategoryPickerProps {
  selected: CategoryKey;
  onSelect: (category: CategoryKey) => void;
}

function CategoryPicker({ selected, onSelect }: CategoryPickerProps) {
  return (
    <div className="cell cat-grid" role="group" aria-label="Category">
      {(Object.entries(CATEGORIES) as [CategoryKey, CategoryInfo][]).map(([key, c]) => (
        <button
          key={key}
          type="button"
          className={`cat-chip ${selected === key ? 'active' : ''}`}
          style={{ '--cat': c.color, '--cat-soft': c.bg } as CSSProperties}
          aria-pressed={selected === key}
          onClick={() => onSelect(key)}
        >
          <span><CategoryIcon category={key} size={20} /></span>
          {c.label}
        </button>
      ))}
    </div>
  );
}

export default memo(CategoryPicker);
