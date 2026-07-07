import { CategoryKey, CategoryInfo } from './types';

export const AV_COLORS = [
  '#FF6B4A', '#4C9AFF', '#9B7EDE', '#22B8A6',
  '#E8B84B', '#E8546F', '#5AA8FF', '#FF8A5B',
];

export const CATEGORIES: Record<CategoryKey, CategoryInfo> = {
  food:      { label: 'Food',      color: 'var(--food-c)',      bg: 'var(--food-bg)' },
  transport: { label: 'Transport', color: 'var(--transport-c)',  bg: 'var(--transport-bg)' },
  hotel:     { label: 'Hotel',     color: 'var(--hotel-c)',      bg: 'var(--hotel-bg)' },
  shopping:  { label: 'Shopping',  color: 'var(--shopping-c)',   bg: 'var(--shopping-bg)' },
  fun:       { label: 'Fun',       color: 'var(--fun-c)',        bg: 'var(--fun-bg)' },
};

export const AVATAR_SIZES = {
  sm: 24,
  md: 28,
  lg: 34,
  xl: 40,
} as const;
