import type { IconType } from 'react-icons';
import {
  FaCity, FaHiking, FaHome, FaLandmark, FaLeaf, FaMountain, FaShip, FaSuitcaseRolling, FaTree, FaUmbrellaBeach,
} from 'react-icons/fa';
import { TripType } from '@/lib/types';

const ICONS: Record<TripType, IconType> = {
  sea: FaUmbrellaBeach,
  hills: FaMountain,
  mountain: FaHiking,
  haor: FaShip,
  forest: FaTree,
  tea: FaLeaf,
  heritage: FaLandmark,
  village: FaHome,
  city: FaCity,
};

export default function TripTypeIcon({ type, size = 18 }: { type: TripType | null; size?: number }) {
  const Icon = type ? ICONS[type] : FaSuitcaseRolling;
  return <Icon size={size} aria-hidden="true" />;
}
