import { seasonOf, isWeekendNight, nightsList, type Season } from './seasons';

export type Category = 'Value' | 'Moderate' | 'Deluxe' | 'Deluxe Villa' | 'Campground' | 'Partner' | 'Disney Springs Area';
export type Area = 'Magic Kingdom' | 'EPCOT' | 'Hollywood Studios' | 'Animal Kingdom' | 'Disney Springs' | 'ESPN Wide World of Sports';

export interface Room { id: string; name: string; sleeps: number; mult: number; }
export interface Resort {
  id: string;
  name: string;
  category: Category;
  area: Area;
  transport: string[];
  perks: string[];
  base: number;          // standard room, value-season weeknight, before tax (2027)
  source: 'reported' | 'est';
  rooms: Room[];
  hue: string;           // card color
  vibe: string;
  parking: number;       // overnight self-parking per night
  resortFee: number;     // per night
}

// Rate anchors (2027, reported from Disney's booking engine by news outlets): Pop Century ~$315 in March,
// ~$258 avg Nov-Dec; All-Star Movies ~$194 and Art of Animation ~$301 avg Nov-Dec; Coronado Springs ~$365 avg
// Nov-Dec; BoardWalk Inn ~$925 in March. Other resorts are modeled relative to these. Disney overnight parking
// is $15 Value / $20 Moderate / $25 Deluxe per night.
const SEASON_MULT: Record<'value' | 'moderate' | 'deluxe', Record<Season, number>> = {
  value: { value: 1, regular: 1.22, summer: 1.32, peak: 1.6, holiday: 1.72 },
  moderate: { value: 1, regular: 1.18, summer: 1.27, peak: 1.48, holiday: 1.6 },
  deluxe: { value: 1, regular: 1.16, summer: 1.22, peak: 1.42, holiday: 1.58 },
};
const WEEKEND = 1.1;

const std = (sleeps = 4) => [
  { id: 'std', name: 'Standard Room', sleeps, mult: 1 },
  { id: 'pref', name: 'Preferred Room', sleeps, mult: 1.12 },
];
const deluxeRooms = (view: string, sleeps = 5) => [
  { id: 'std', name: 'Standard View', sleeps, mult: 1 },
  { id: 'view', name: view, sleeps, mult: 1.3 },
  { id: 'club', name: 'Club Level', sleeps, mult: 1.65 },
];
const villaRooms = (studioSleeps = 4) => [
  { id: 'studio', name: 'Deluxe Studio', sleeps: studioSleeps, mult: 1 },
  { id: '1br', name: 'One-Bedroom Villa', sleeps: 4, mult: 1.95 },
  { id: '2br', name: 'Two-Bedroom Villa', sleeps: 8, mult: 3.25 },
];

const D = (r: Omit<Resort, 'parking' | 'resortFee'> & { parking?: number; resortFee?: number }): Resort => ({
  parking: r.category === 'Value' ? 15 : r.category === 'Moderate' || r.category === 'Campground' ? 20 : 25,
  resortFee: 0,
  ...r,
});

const EE = 'Early Theme Park Entry';
const EEH = 'Extended Evening Hours';
const DTD = 'Free Disney transportation';

export const RESORTS: Resort[] = [
  // Value
  D({ id: 'asmo', name: "Disney's All-Star Movies Resort", category: 'Value', area: 'Animal Kingdom', transport: ['Bus'], perks: [EE, DTD], base: 141, source: 'reported', rooms: std(4), hue: '#F6C945', vibe: 'Giant movie icons, budget friendly' }),
  D({ id: 'asmu', name: "Disney's All-Star Music Resort", category: 'Value', area: 'Animal Kingdom', transport: ['Bus'], perks: [EE, DTD], base: 141, source: 'est', rooms: [...std(4), { id: 'suite', name: 'Family Suite', sleeps: 6, mult: 2.3 }], hue: '#B9A6E0', vibe: 'Guitar pools, family suites' }),
  D({ id: 'assp', name: "Disney's All-Star Sports Resort", category: 'Value', area: 'Animal Kingdom', transport: ['Bus'], perks: [EE, DTD], base: 138, source: 'est', rooms: std(4), hue: '#4FB3BF', vibe: 'Stadium-sized fun, lowest Disney rates' }),
  D({ id: 'pop', name: "Disney's Pop Century Resort", category: 'Value', area: 'EPCOT', transport: ['Skyliner', 'Bus'], perks: [EE, DTD], base: 188, source: 'reported', rooms: std(4), hue: '#EE7D6B', vibe: 'Decades of pop culture, Skyliner access' }),
  D({ id: 'aoa', name: "Disney's Art of Animation Resort", category: 'Value', area: 'EPCOT', transport: ['Skyliner', 'Bus'], perks: [EE, DTD], base: 180, source: 'reported', rooms: [{ id: 'std', name: 'Little Mermaid Standard', sleeps: 4, mult: 1 }, { id: 'suite', name: 'Family Suite', sleeps: 6, mult: 2.25 }], hue: '#5FB7D4', vibe: 'Walk-into-the-movie family suites' }),
  // Moderate
  D({ id: 'cbr', name: "Disney's Caribbean Beach Resort", category: 'Moderate', area: 'EPCOT', transport: ['Skyliner', 'Bus'], perks: [EE, DTD], base: 262, source: 'est', rooms: [...std(5), { id: 'pirate', name: 'Pirate-Themed Room', sleeps: 4, mult: 1.1 }], hue: '#4FB3BF', vibe: 'Island villages and the Skyliner hub' }),
  D({ id: 'cor', name: "Disney's Coronado Springs Resort", category: 'Moderate', area: 'Animal Kingdom', transport: ['Bus'], perks: [EE, DTD], base: 275, source: 'reported', rooms: [{ id: 'std', name: 'Standard Room', sleeps: 4, mult: 1 }, { id: 'gd', name: 'Gran Destino Tower', sleeps: 4, mult: 1.35 }, { id: 'gdclub', name: 'Gran Destino Club Level', sleeps: 4, mult: 1.9 }], hue: '#E3A73B', vibe: 'Lakeside Spanish style, rooftop dining' }),
  D({ id: 'pofq', name: "Disney's Port Orleans Resort - French Quarter", category: 'Moderate', area: 'Disney Springs', transport: ['Boat', 'Bus'], perks: [EE, DTD], base: 268, source: 'est', rooms: std(4), hue: '#8FB78A', vibe: 'Mardi Gras charm, boat to Disney Springs' }),
  D({ id: 'por', name: "Disney's Port Orleans Resort - Riverside", category: 'Moderate', area: 'Disney Springs', transport: ['Boat', 'Bus'], perks: [EE, DTD], base: 262, source: 'est', rooms: [...std(5), { id: 'royal', name: 'Royal Guest Room', sleeps: 4, mult: 1.12 }], hue: '#C8642B', vibe: 'Southern river town, royal rooms' }),
  D({ id: 'fwc', name: "Disney's Fort Wilderness Campsites", category: 'Campground', area: 'Magic Kingdom', transport: ['Boat', 'Bus'], perks: [EE, DTD], base: 92, source: 'est', rooms: [{ id: 'tent', name: 'Tent or Pop-Up Site', sleeps: 10, mult: 1 }, { id: 'full', name: 'Full Hook-Up Site', sleeps: 10, mult: 1.25 }, { id: 'prem', name: 'Premium Site', sleeps: 10, mult: 1.5 }], hue: '#7C8A3E', vibe: 'Campfires, trails, boat to MK' }),
  // Deluxe
  D({ id: 'akl', name: "Disney's Animal Kingdom Lodge", category: 'Deluxe', area: 'Animal Kingdom', transport: ['Bus'], perks: [EE, EEH, DTD], base: 405, source: 'est', rooms: deluxeRooms('Savanna View', 4), hue: '#C9563F', vibe: 'Giraffes outside your balcony' }),
  D({ id: 'bwi', name: "Disney's BoardWalk Inn", category: 'Deluxe', area: 'EPCOT', transport: ['Walk', 'Boat', 'Bus'], perks: [EE, EEH, DTD], base: 610, source: 'reported', rooms: deluxeRooms('Water View', 5), hue: '#EE7D6B', vibe: 'Seaside boardwalk, walk to EPCOT' }),
  D({ id: 'bc', name: "Disney's Beach Club Resort", category: 'Deluxe', area: 'EPCOT', transport: ['Walk', 'Boat', 'Bus'], perks: [EE, EEH, DTD], base: 600, source: 'est', rooms: deluxeRooms('Water View', 5), hue: '#5FB7D4', vibe: 'Stormalong Bay pool, walk to EPCOT' }),
  D({ id: 'yc', name: "Disney's Yacht Club Resort", category: 'Deluxe', area: 'EPCOT', transport: ['Walk', 'Boat', 'Bus'], perks: [EE, EEH, DTD], base: 610, source: 'est', rooms: deluxeRooms('Water View', 5), hue: '#2C8C99', vibe: 'Nautical New England, walk to EPCOT' }),
  D({ id: 'con', name: "Disney's Contemporary Resort", category: 'Deluxe', area: 'Magic Kingdom', transport: ['Monorail', 'Walk', 'Bus'], perks: [EE, EEH, DTD], base: 640, source: 'est', rooms: deluxeRooms('Theme Park View', 5), hue: '#8E9BE8', vibe: 'Monorail runs through the lobby' }),
  D({ id: 'gf', name: "Disney's Grand Floridian Resort & Spa", category: 'Deluxe', area: 'Magic Kingdom', transport: ['Monorail', 'Boat', 'Walk', 'Bus'], perks: [EE, EEH, DTD], base: 820, source: 'est', rooms: deluxeRooms('Theme Park View', 5), hue: '#F4B6C6', vibe: 'Victorian flagship on the monorail' }),
  D({ id: 'poly', name: "Disney's Polynesian Village Resort", category: 'Deluxe', area: 'Magic Kingdom', transport: ['Monorail', 'Boat', 'Bus'], perks: [EE, EEH, DTD], base: 760, source: 'est', rooms: deluxeRooms('Theme Park View', 5), hue: '#C8642B', vibe: 'South Pacific vibes, Dole Whip' }),
  D({ id: 'wl', name: "Disney's Wilderness Lodge", category: 'Deluxe', area: 'Magic Kingdom', transport: ['Boat', 'Bus'], perks: [EE, EEH, DTD], base: 520, source: 'est', rooms: deluxeRooms('Courtyard View', 5), hue: '#7C8A3E', vibe: 'National park lodge, geyser pool' }),
  // Deluxe Villas (DVC rooms rentable as cash)
  D({ id: 'riv', name: "Disney's Riviera Resort", category: 'Deluxe Villa', area: 'EPCOT', transport: ['Skyliner', 'Bus'], perks: [EE, EEH, DTD], base: 560, source: 'est', rooms: [{ id: 'tower', name: 'Tower Studio', sleeps: 2, mult: 0.85 }, ...villaRooms(5)], hue: '#E889B5', vibe: 'European elegance on the Skyliner' }),
  D({ id: 'blt', name: 'Bay Lake Tower at Contemporary', category: 'Deluxe Villa', area: 'Magic Kingdom', transport: ['Monorail', 'Walk', 'Bus'], perks: [EE, EEH, DTD], base: 600, source: 'est', rooms: villaRooms(5), hue: '#8E9BE8', vibe: 'Walk to MK, fireworks views' }),
  D({ id: 'cc', name: 'Copper Creek Villas & Cabins', category: 'Deluxe Villa', area: 'Magic Kingdom', transport: ['Boat', 'Bus'], perks: [EE, EEH, DTD], base: 560, source: 'est', rooms: villaRooms(4), hue: '#C8642B', vibe: 'Rustic villas at Wilderness Lodge' }),
  D({ id: 'kid', name: 'Kidani Village at Animal Kingdom Lodge', category: 'Deluxe Villa', area: 'Animal Kingdom', transport: ['Bus'], perks: [EE, EEH, DTD], base: 470, source: 'est', rooms: villaRooms(4), hue: '#E3A73B', vibe: 'Savanna villas with full kitchens' }),
  D({ id: 'okw', name: "Disney's Old Key West Resort", category: 'Deluxe Villa', area: 'Disney Springs', transport: ['Boat', 'Bus'], perks: [EE, EEH, DTD], base: 440, source: 'est', rooms: villaRooms(4), hue: '#4FB3BF', vibe: 'Key West cottages, huge rooms' }),
  D({ id: 'ssr', name: "Disney's Saratoga Springs Resort & Spa", category: 'Deluxe Villa', area: 'Disney Springs', transport: ['Walk', 'Boat', 'Bus'], perks: [EE, EEH, DTD], base: 430, source: 'est', rooms: villaRooms(4), hue: '#8FB78A', vibe: 'Walk to Disney Springs' }),
  D({ id: 'pvb', name: 'Disney\'s Polynesian Villas & Bungalows', category: 'Deluxe Villa', area: 'Magic Kingdom', transport: ['Monorail', 'Boat', 'Bus'], perks: [EE, EEH, DTD], base: 700, source: 'est', rooms: [...villaRooms(5), { id: 'bung', name: 'Bora Bora Bungalow', sleeps: 8, mult: 6.2 }], hue: '#C8642B', vibe: 'Overwater bungalows on the lagoon' }),
  // Partner hotels on Disney property
  D({ id: 'swan', name: 'Walt Disney World Swan', category: 'Partner', area: 'EPCOT', transport: ['Walk', 'Boat', 'Skyliner', 'Bus'], perks: [EE, EEH, DTD], base: 360, source: 'est', rooms: deluxeRooms('Water View', 4), hue: '#5FB7D4', vibe: 'Marriott points, walk to EPCOT', parking: 38, resortFee: 45 }),
  D({ id: 'dolphin', name: 'Walt Disney World Dolphin', category: 'Partner', area: 'EPCOT', transport: ['Walk', 'Boat', 'Skyliner', 'Bus'], perks: [EE, EEH, DTD], base: 350, source: 'est', rooms: deluxeRooms('Water View', 4), hue: '#4FB3BF', vibe: 'Big pools, great dining', parking: 38, resortFee: 45 }),
  D({ id: 'fs', name: 'Four Seasons Resort Orlando', category: 'Partner', area: 'Magic Kingdom', transport: ['Shuttle'], perks: [EE, EEH], base: 1050, source: 'est', rooms: deluxeRooms('Fireworks View', 4), hue: '#B9A6E0', vibe: 'Luxury, lazy river, rooftop fireworks', parking: 40, resortFee: 50 }),
  // Disney Springs area hotels
  D({ id: 'hbvp', name: 'Hilton Buena Vista Palace', category: 'Disney Springs Area', area: 'Disney Springs', transport: ['Walk to Springs', 'Shuttle'], perks: [EE], base: 185, source: 'est', rooms: std(4), hue: '#8FB78A', vibe: 'Across the street from Disney Springs', parking: 35, resortFee: 40 }),
  D({ id: 'drury', name: 'Drury Plaza Hotel Orlando', category: 'Disney Springs Area', area: 'Disney Springs', transport: ['Shuttle'], perks: [EE, 'Free hot breakfast'], base: 205, source: 'est', rooms: std(4), hue: '#E3A73B', vibe: 'Free breakfast and evening snacks', parking: 30, resortFee: 0 }),
  D({ id: 'wynd', name: 'Wyndham Garden Lake Buena Vista', category: 'Disney Springs Area', area: 'Disney Springs', transport: ['Walk to Springs', 'Shuttle'], perks: [EE], base: 128, source: 'est', rooms: std(4), hue: '#F2C46D', vibe: 'Cheapest walk to Disney Springs', parking: 25, resortFee: 30 }),
];

export const CATEGORIES: Category[] = ['Value', 'Moderate', 'Deluxe', 'Deluxe Villa', 'Campground', 'Partner', 'Disney Springs Area'];
export const HOTEL_TAX = 0.125;

function multKey(c: Category): 'value' | 'moderate' | 'deluxe' {
  if (c === 'Value' || c === 'Disney Springs Area') return 'value';
  if (c === 'Moderate' || c === 'Campground') return 'moderate';
  return 'deluxe';
}

export function nightlyRate(r: Resort, room: Room, iso: string) {
  let rate = r.base * room.mult * SEASON_MULT[multKey(r.category)][seasonOf(iso)];
  if (isWeekendNight(iso)) rate *= WEEKEND;
  return Math.round(rate);
}

export interface StayQuote { nightly: number[]; avg: number; subtotal: number; tax: number; fees: number; total: number; }
export function quoteStay(r: Resort, room: Room, checkIn: string, nights: number): StayQuote {
  const nightly = nightsList(checkIn, nights).map((d) => nightlyRate(r, room, d));
  const subtotal = nightly.reduce((a, b) => a + b, 0);
  const fees = r.resortFee * nights;
  const tax = Math.round((subtotal + fees) * HOTEL_TAX);
  return { nightly, avg: Math.round(subtotal / Math.max(1, nights)), subtotal, tax, fees, total: subtotal + fees + tax };
}

export const resortById = (id: string | null) => RESORTS.find((r) => r.id === id) ?? null;
