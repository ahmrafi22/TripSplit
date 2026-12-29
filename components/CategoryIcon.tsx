'use client';

import { createElement } from 'react';
import { CategoryKey, TripType } from '@/lib/types';
import { useTripType } from '@/lib/useTripType';
import { FiCoffee, FiMapPin, FiShoppingBag } from 'react-icons/fi';
import {
  FaBinoculars, FaCamera, FaCampground, FaFutbol, FaHiking, FaHome, FaHotel, FaShip, FaSwimmer, FaTicketAlt, FaUmbrellaBeach,
} from 'react-icons/fa';

type Icon = React.ComponentType<{ size?: number; className?: string }>;

const iconMap: Record<CategoryKey, Icon> = {
  food: FiCoffee,
  transport: FiMapPin,
  hotel: FaHotel,
  shopping: FiShoppingBag,
  fun: FaUmbrellaBeach,
};

/** An umbrella on the beach says little about a trek */
const byTripType: Partial<Record<TripType, Partial<Record<CategoryKey, Icon>>>> = {
  hills: { fun: FaCamera },
  mountain: { hotel: FaCampground, fun: FaHiking },
  haor: { hotel: FaShip, fun: FaSwimmer },
  forest: { fun: FaBinoculars },
  tea: { fun: FaCamera },
  heritage: { fun: FaTicketAlt },
  village: { hotel: FaHome, fun: FaFutbol },
  city: { fun: FaTicketAlt },
};

interface CategoryIconProps {
  category: CategoryKey;
  size?: number;
  className?: string;
}

export default function CategoryIcon({ category, size = 18, className = '' }: CategoryIconProps) {
  const tripType = useTripType();
  const icon = (tripType && byTripType[tripType]?.[category]) || iconMap[category] || FiCoffee;
  return createElement(icon, { size, className });
}
