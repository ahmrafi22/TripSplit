import { CATEGORIES } from './constants';
import { CategoryKey, TripRow, TripType } from './types';

export interface TripTypeInfo {
  label: string;
  /** Known places of this type, shown while choosing */
  places: string;
  color: string;
  /** Categories that go by another name on this type of trip */
  names?: Partial<Record<CategoryKey, string>>;
  /** Titles to pick from. The first one is saved when no title is given, so it fits most expenses. */
  suggestions: Record<CategoryKey, string[]>;
}

/** The types of trip people take in Bangladesh, in the order they are offered. */
export const TRIP_TYPES: Record<TripType, TripTypeInfo> = {
  sea: {
    label: 'Sea',
    places: 'Cox’s Bazar, Saint Martin, Kuakata',
    color: '#3F8CF0',
    names: { fun: 'Beach fun' },
    suggestions: {
      food: ['Lunch by the beach', 'Fried rupchanda for everyone', 'Crab fry on the beach', 'Green coconuts'],
      transport: ['Night bus tickets', 'Ship to Saint Martin', 'Tomtom to the beach', 'Chander gari on Marine Drive'],
      hotel: ['Sea-view hotel room', 'Resort for two nights', 'Cottage on Saint Martin', 'Hotel booking deposit'],
      shopping: ['Souvenirs from the beach market', 'Dried fish to take home', 'Burmese pickles', 'Sandals and sun hats'],
      fun: ['Beach chairs and umbrella', 'Speedboat ride', 'Jet ski on the waves', 'Beach photographer'],
    },
  },
  hills: {
    label: 'Hills',
    places: 'Sajek, Rangamati, Khagrachari, Nilgiri',
    color: '#2FA66A',
    names: { hotel: 'Cottage', fun: 'Sights' },
    suggestions: {
      food: ['Breakfast with a view', 'Bamboo chicken for everyone', 'Hill-style lunch', 'Tea at the viewpoint'],
      transport: ['Chander gari for the group', 'Night bus to the hills', 'Boat on Kaptai Lake', 'CNG to the viewpoint'],
      hotel: ['Hilltop cottage for two nights', 'Cottage booking deposit', 'Room above the clouds', 'Extra bed in the cottage'],
      shopping: ['Handwoven shawls', 'Fruit from the hill market', 'Bamboo crafts', 'Local honey and turmeric'],
      fun: ['Viewpoint entry tickets', 'Guide to Konglak Hill', 'Alutila Cave tickets', 'Hanging bridge tickets'],
    },
  },
  mountain: {
    label: 'Mountain',
    places: 'Keokradong, Boga Lake, Nafakhum',
    color: '#8468D6',
    names: { hotel: 'Stay', shopping: 'Supplies', fun: 'Trekking' },
    suggestions: {
      food: ['Lunch in a hill village', 'Dry food for the trail', 'Water and oral saline', 'Campfire dinner'],
      transport: ['Chander gari to the trail', 'Night bus to Bandarban', 'Boat up the Sangu River', 'Jeep back to town'],
      hotel: ['Night in a village house', 'Tent rental', 'Cottage by Boga Lake', 'Hotel in Bandarban town'],
      shopping: ['Trekking sandals', 'Raincoats and torches', 'First aid and mosquito cream', 'Rope and walking sticks'],
      fun: ['Trekking guide', 'Porter for the bags', 'Guide registration fee', 'Life jackets for the falls'],
    },
  },
  haor: {
    label: 'Haor',
    places: 'Tanguar Haor, Nikli, Hakaluki',
    color: '#17A398',
    names: { hotel: 'Houseboat', fun: 'Water fun' },
    suggestions: {
      food: ['Meals on the boat', 'Fresh haor fish for lunch', 'Duck curry with rice', 'Tea at the ghat'],
      transport: ['Night bus to Sunamganj', 'CNG to the ghat', 'Motorbikes to Niladri Lake', 'Boat across the haor'],
      hotel: ['Houseboat for one night', 'Houseboat booking deposit', 'Extra cabin on the boat', 'Rest house near the ghat'],
      shopping: ['Gamchha for everyone', 'Umbrellas and caps', 'Fish to take home', 'Local sweets to take home'],
      fun: ['Life jackets for everyone', 'Small boat to the watchtower', 'Kayak rental', 'Shimul Bagan tickets'],
    },
  },
  forest: {
    label: 'Forest',
    places: 'Sundarbans, Lawachara, Ratargul',
    color: '#5A9A3C',
    names: { hotel: 'Stay', fun: 'Explore' },
    suggestions: {
      food: ['Packed lunch for the forest', 'Meals on the ship', 'Snacks for the trail', 'Drinking water'],
      transport: ['Boat into the forest', 'Bus to Khulna', 'Small boat in Ratargul', 'Jeep to the forest gate'],
      hotel: ['Ship cabin for two nights', 'Eco cottage near the forest', 'Tour package deposit', 'Forest rest house'],
      shopping: ['Sundarbans honey', 'Mosquito cream', 'Caps and water bottles', 'Tiger souvenirs'],
      fun: ['Forest entry tickets', 'Guide and armed guard', 'Karamjal entry tickets', 'Canoe through the creeks'],
    },
  },
  tea: {
    label: 'Tea garden',
    places: 'Sreemangal, Sylhet, Jaflong',
    color: '#7C9A2E',
    names: { hotel: 'Resort', fun: 'Sights' },
    suggestions: {
      food: ['Breakfast at the resort', 'Seven-layer tea', 'Lunch at Panshi', 'Beef with satkora'],
      transport: ['CNG for the day', 'Train to Sreemangal', 'Bus to Sylhet', 'Jeep through the gardens'],
      hotel: ['Resort for two nights', 'Resort booking deposit', 'Tea garden bungalow', 'Cottage by the garden'],
      shopping: ['Tea leaves to take home', 'Manipuri shawls', 'Lemons and pineapples', 'Tea gift boxes'],
      fun: ['Tea museum tickets', 'Boat ride at Jaflong', 'Guide for the gardens', 'Madhabpur Lake entry'],
    },
  },
  heritage: {
    label: 'Heritage',
    places: 'Paharpur, Mahasthangarh, Sonargaon, Bagerhat',
    color: '#C98A1B',
    names: { shopping: 'Crafts', fun: 'Sights' },
    suggestions: {
      food: ['Lunch near the site', 'Bogura doi for everyone', 'Kacchi in Old Dhaka', 'Tea and snacks'],
      transport: ['Microbus for the day', 'Train tickets', 'Rickshaws around the site', 'CNG to the museum'],
      hotel: ['Hotel in town', 'Rooms for two nights', 'Motel near the site', 'Hotel booking deposit'],
      shopping: ['Souvenirs from the site', 'Jamdani from Sonargaon', 'Nakshi kantha', 'Terracotta crafts'],
      fun: ['Site entry tickets', 'Museum tickets', 'Local guide', 'Panam City tickets'],
    },
  },
  village: {
    label: 'Village',
    places: 'Your own village, a winter picnic, a mela',
    color: '#DE7440',
    names: { hotel: 'Homestay', shopping: 'Bazaar' },
    suggestions: {
      food: ['Fresh fish for lunch', 'Date juice and pitha', 'Groceries for the feast', 'Sweets for the family'],
      transport: ['Bus to the village', 'Launch tickets', 'Van ride to the bazaar', 'CNG from the station'],
      hotel: ['Homestay for two nights', 'Homestay deposit', 'Rest house in town', 'Bedding and mosquito nets'],
      shopping: ['Weekly haat shopping', 'Gifts for the family', 'Lungi and gamchha', 'Vegetables to take home'],
      fun: ['Boat on the river', 'Rides at the mela', 'Fishing for the day', 'Badminton set and lights'],
    },
  },
  city: {
    label: 'City',
    places: 'Dhaka, Chattogram, Rajshahi',
    color: '#DC5A8C',
    names: { fun: 'Outing' },
    suggestions: {
      food: ['Breakfast near the hotel', 'Kacchi biryani for everyone', 'Fuchka and chotpoti', 'Coffee break'],
      transport: ['Rides across town', 'Metro rail tickets', 'Rickshaw rides', 'Train tickets'],
      hotel: ['Hotel room for two nights', 'Serviced apartment', 'Hotel booking deposit', 'Early check-in fee'],
      shopping: ['Clothes from the market', 'Gifts for the family', 'Punjabi and sarees', 'Sweets to take home'],
      fun: ['Museum tickets', 'Cinema tickets', 'Park entry', 'River cruise'],
    },
  },
};

/** For trips without a type */
const ANY_TRIP: TripTypeInfo['suggestions'] = {
  food: [
    'Breakfast at the cafe',
    'Lunch by the beach',
    'Dinner at a local restaurant',
    'Street food snacks',
  ],
  transport: [
    'CNG ride to the falls',
    'Bus tickets for the group',
    'Shared Uber to the spot',
    'Ferry crossing',
  ],
  hotel: [
    'Hotel room for two nights',
    'Resort booking deposit',
    'Airbnb for the weekend',
    'Hostel beds for the group',
  ],
  shopping: [
    'Souvenirs from the market',
    'Handicraft gifts',
    'Local spices & tea',
    'T-shirt from the gift shop',
  ],
  fun: [
    'Boat ride on the river',
    'Entry tickets to the park',
    'Guide for the day hike',
    'Camera rental for photos',
  ],
};

export function isTripType(value: unknown): value is TripType {
  return typeof value === 'string' && Object.hasOwn(TRIP_TYPES, value);
}

/** The type of a trip, or null when it has none or one this version does not know */
export function typeOf(trip: Pick<TripRow, 'type'>): TripType | null {
  return isTripType(trip.type) ? trip.type : null;
}

export function categoryName(type: TripType | null, category: CategoryKey): string {
  return (type && TRIP_TYPES[type].names?.[category]) ?? (CATEGORIES[category] ?? CATEGORIES.fun).label;
}

export function suggestionsFor(type: TripType | null, category: CategoryKey): string[] {
  const suggestions = type ? TRIP_TYPES[type].suggestions : ANY_TRIP;
  return suggestions[category] ?? suggestions.food;
}
