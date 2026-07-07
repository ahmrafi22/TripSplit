'use client';

import { CategoryKey } from '@/lib/types';
import { FiCoffee, FiMapPin, FiShoppingBag } from 'react-icons/fi';
import { FaHotel, FaUmbrellaBeach } from 'react-icons/fa';

const iconMap: Record<CategoryKey, React.ComponentType<{ size?: number; className?: string }>> = {
  food: FiCoffee,
  transport: FiMapPin,
  hotel: FaHotel,
  shopping: FiShoppingBag,
  fun: FaUmbrellaBeach,
};

interface CategoryIconProps {
  category: CategoryKey;
  size?: number;
  className?: string;
}

export default function CategoryIcon({ category, size = 18, className = '' }: CategoryIconProps) {
  const Icon = iconMap[category] || FiCoffee;
  return <Icon size={size} className={className} />;
}
