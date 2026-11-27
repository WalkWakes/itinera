import { seasonOf, isWeekendNight, nightsList, type Season } from './seasons';
import { UOR_RESORTS, UOR_META, UOR_PINS, uorMinutes, type UorPark } from './universal';

export type Category = 'Value' | 'Moderate' | 'Deluxe' | 'Deluxe Villa' | 'Campground' | 'Partner' | 'Disney Springs Area'
  | 'Signature Collection' | 'Preferred' | 'Prime Value' | 'Value Inn';
export type Area = string;
export type DestId = 'wdw' | 'uor';

export interface Room { id: string; name: string; sleeps: number; mult: number; }
export interface Resort {
  id: string;
  dest: DestId;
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

const D = (r: Omit<Resort, 'parking' | 'resortFee' | 'dest'> & { parking?: number; resortFee?: number }): Resort => ({
  dest: 'wdw',
  parking: r.category === 'Value' ? 15 : r.category === 'Moderate' || r.category === 'Campground' ? 20 : 25,
  resortFee: 0,
  ...r,
});

const EE = 'Early Theme Park Entry';
const EEH = 'Extended Evening Hours';
const DTD = 'Free Disney transportation';

const WDW_RESORTS: Resort[] = [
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

export const RESORTS: Resort[] = [...WDW_RESORTS, ...UOR_RESORTS];
export const resortsFor = (dest: DestId) => RESORTS.filter((r) => r.dest === dest);

export const CATEGORIES: Category[] = ['Value', 'Moderate', 'Deluxe', 'Deluxe Villa', 'Campground', 'Partner', 'Disney Springs Area'];
export const UOR_CATEGORIES: Category[] = ['Value Inn', 'Prime Value', 'Preferred', 'Signature Collection'];
export const categoriesFor = (dest: DestId) => (dest === 'uor' ? UOR_CATEGORIES : CATEGORIES);
export const HOTEL_TAX = 0.125;

function multKey(c: Category): 'value' | 'moderate' | 'deluxe' {
  if (c === 'Value' || c === 'Disney Springs Area' || c === 'Value Inn' || c === 'Prime Value') return 'value';
  if (c === 'Moderate' || c === 'Campground' || c === 'Preferred') return 'moderate';
  return 'deluxe';
}

export function nightlyRate(r: Resort, room: Room, iso: string) {
  let rate = r.base * room.mult * SEASON_MULT[multKey(r.category)][seasonOf(iso)];
  if (isWeekendNight(iso)) rate *= WEEKEND;
  return Math.round(rate);
}

export interface StayQuote { nightly: number[]; avg: number; subtotal: number; tax: number; fees: number; total: number; }
export function quoteStay(r: Resort, room: Room, checkIn: string, nights: number, discount = 0): StayQuote {
  const nightly = nightsList(checkIn, nights).map((d) => Math.round(nightlyRate(r, room, d) * (1 - discount)));
  const subtotal = nightly.reduce((a, b) => a + b, 0);
  const fees = r.resortFee * nights;
  const tax = Math.round((subtotal + fees) * HOTEL_TAX);
  return { nightly, avg: Math.round(subtotal / Math.max(1, nights)), subtotal, tax, fees, total: subtotal + fees + tax };
}

export const resortById = (id: string | null) => RESORTS.find((r) => r.id === id) ?? null;

// ---- Details for comparing resorts ----
// x/y place each resort on Itinera's own stylized property map (0-100 grid, not an official map).
// Room sizes are typical standard-room square footage. Scores (1-5) are Itinera's editorial ratings.
export interface ResortMeta { sqft: number; theming: number; pool: number; dining: number; x: number; y: number; }
export const RESORT_META: Record<string, ResortMeta> = {
  asmo: { sqft: 260, theming: 3, pool: 2, dining: 1, x: 21, y: 87 },
  asmu: { sqft: 260, theming: 3, pool: 2, dining: 1, x: 26, y: 89 },
  assp: { sqft: 260, theming: 2, pool: 2, dining: 1, x: 23, y: 93 },
  pop: { sqft: 260, theming: 3, pool: 2, dining: 2, x: 40, y: 72 },
  aoa: { sqft: 260, theming: 4, pool: 4, dining: 2, x: 45, y: 75 },
  cbr: { sqft: 314, theming: 3, pool: 4, dining: 3, x: 47, y: 58 },
  cor: { sqft: 314, theming: 3, pool: 4, dining: 4, x: 26, y: 70 },
  pofq: { sqft: 314, theming: 4, pool: 2, dining: 2, x: 79, y: 34 },
  por: { sqft: 314, theming: 4, pool: 3, dining: 3, x: 74, y: 30 },
  fwc: { sqft: 0, theming: 4, pool: 3, dining: 3, x: 40, y: 18 },
  akl: { sqft: 344, theming: 5, pool: 4, dining: 5, x: 8, y: 74 },
  bwi: { sqft: 371, theming: 4, pool: 3, dining: 4, x: 58, y: 52 },
  bc: { sqft: 381, theming: 4, pool: 5, dining: 4, x: 54, y: 46 },
  yc: { sqft: 381, theming: 4, pool: 5, dining: 4, x: 52, y: 44 },
  con: { sqft: 394, theming: 3, pool: 3, dining: 5, x: 30, y: 18 },
  gf: { sqft: 440, theming: 5, pool: 4, dining: 5, x: 14, y: 26 },
  poly: { sqft: 415, theming: 5, pool: 4, dining: 4, x: 18, y: 34 },
  wl: { sqft: 340, theming: 5, pool: 4, dining: 4, x: 33, y: 10 },
  riv: { sqft: 436, theming: 5, pool: 3, dining: 5, x: 50, y: 56 },
  blt: { sqft: 356, theming: 3, pool: 3, dining: 5, x: 32, y: 21 },
  cc: { sqft: 356, theming: 5, pool: 4, dining: 4, x: 36, y: 9 },
  kid: { sqft: 366, theming: 5, pool: 4, dining: 4, x: 6, y: 79 },
  okw: { sqft: 376, theming: 3, pool: 3, dining: 2, x: 70, y: 38 },
  ssr: { sqft: 355, theming: 3, pool: 3, dining: 2, x: 76, y: 48 },
  pvb: { sqft: 447, theming: 5, pool: 4, dining: 4, x: 20, y: 37 },
  swan: { sqft: 360, theming: 3, pool: 4, dining: 4, x: 52, y: 52 },
  dolphin: { sqft: 360, theming: 3, pool: 5, dining: 5, x: 54, y: 56 },
  fs: { sqft: 500, theming: 4, pool: 5, dining: 5, x: 42, y: 28 },
  hbvp: { sqft: 340, theming: 2, pool: 3, dining: 3, x: 88, y: 42 },
  drury: { sqft: 300, theming: 2, pool: 3, dining: 3, x: 90, y: 30 },
  wynd: { sqft: 300, theming: 1, pool: 2, dining: 2, x: 86, y: 50 },
  ...UOR_META,
};

export type Pin = { name: string; x: number; y: number; color: string };
export const PARK_PINS: Record<'mk' | 'epcot' | 'dhs' | 'ak' | 'ds', Pin> = {
  mk: { name: 'Magic Kingdom', x: 22, y: 16, color: '#E889B5' },
  epcot: { name: 'EPCOT', x: 62, y: 46, color: '#4FB3BF' },
  dhs: { name: 'Hollywood Studios', x: 52, y: 66, color: '#EE7D6B' },
  ak: { name: 'Animal Kingdom', x: 14, y: 66, color: '#5BA35A' },
  ds: { name: 'Disney Springs', x: 82, y: 40, color: '#F6C945' },
};

export const pinsFor = (dest: DestId): Record<string, Pin> => (dest === 'uor' ? UOR_PINS : PARK_PINS);
export const parkColor = (park: string) => (PARK_PINS as Record<string, Pin>)[park]?.color ?? (UOR_PINS as Record<string, Pin>)[park]?.color ?? '#999';
export const parkPinName = (park: string) => (PARK_PINS as Record<string, Pin>)[park]?.name ?? (UOR_PINS as Record<string, Pin>)[park]?.name ?? park;

/** Rough door-to-gate minutes from a resort to a park, using distance and the fastest transport it has. */
export function travelMinutes(r: Resort, park: string) {
  if (r.dest === 'uor') return uorMinutes(r, park as UorPark);
  const m = RESORT_META[r.id];
  const p = PARK_PINS[park as 'mk'];
  if (!p) return 30;
  if (!m) return 30;
  const dist = Math.hypot(m.x - p.x, m.y - p.y);
  let min = 10 + dist * 0.42;
  const t = r.transport;
  if (park === 'mk' && t.includes('Monorail')) min = Math.min(min, 10);
  if (park === 'mk' && r.area === 'Magic Kingdom' && t.includes('Boat')) min = Math.min(min, 14);
  if (park === 'mk' && (r.id === 'con' || r.id === 'blt')) min = 8;
  if ((park === 'epcot' || park === 'dhs') && t.includes('Skyliner')) min = Math.min(min, 16);
  if ((park === 'epcot' || park === 'dhs') && r.area === 'EPCOT' && t.includes('Walk')) min = Math.min(min, park === 'epcot' ? 10 : 18);
  if (park === 'epcot' && t.includes('Monorail')) min = Math.max(min, 25);
  if (t.includes('Shuttle') && !t.includes('Bus')) min += 8;
  return Math.round(min);
}
