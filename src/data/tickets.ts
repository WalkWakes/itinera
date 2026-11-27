import { seasonOf, isWeekendNight, type Season } from './seasons';

// Source notes (see SOURCES.md):
// - Official 2027 1-day ranges from Disney's date-based calendar: lows of $119 (Animal Kingdom) and $129 (EPCOT);
//   Jan-Oct 2027 peaks of $219 MK, $214 EPCOT, $209 DHS, $189 AK; holiday peak reported at $229.
// - Daily values between those bounds are modeled by season.
export type WdwPark = 'mk' | 'epcot' | 'dhs' | 'ak';
export type ParkId = WdwPark | 'usf' | 'ioa' | 'epic' | 'vb';
export const PARKS: { id: WdwPark; name: string; short: string }[] = [
  { id: 'mk', name: 'Magic Kingdom', short: 'MK' },
  { id: 'epcot', name: 'EPCOT', short: 'EPCOT' },
  { id: 'dhs', name: "Disney's Hollywood Studios", short: 'DHS' },
  { id: 'ak', name: "Disney's Animal Kingdom", short: 'AK' },
];

const TIER: Record<Season, number> = { value: 0, regular: 1, summer: 2, peak: 3, holiday: 4 };
const ONE_DAY: Record<WdwPark, number[]> = {
  mk: [139, 164, 184, 219, 229],
  dhs: [129, 154, 174, 209, 224],
  epcot: [129, 149, 169, 214, 224],
  ak: [119, 134, 154, 189, 209],
};

// Per-ticket multiplier on the start-date base price. Multi-day tickets get cheaper per day.
const MULTI = [0, 1, 1.93, 2.72, 3.36, 3.62, 3.85, 4.05, 4.25, 4.45, 4.62];

export const TAX = 0.065;
export const HOPPER_1DAY = 67;
export const HOPPER_MULTI = (days: number) => (days <= 3 ? 85 : 95);
export const WATER_PARK_OPTION = 75;
export const CHILD_FACTOR = 0.96; // ages 3-9

function tierFor(iso: string) {
  let t = TIER[seasonOf(iso)];
  if (t < 3 && isWeekendNight(iso)) t += 1; // Fri/Sat demand bump
  return t;
}

export function oneDayPrice(park: WdwPark, iso: string) {
  return ONE_DAY[park][tierFor(iso)];
}

export interface TicketQuote { perAdult: number; perChild: number; adults: number; children: number; infants: number; subtotal: number; tax: number; total: number; perDay: number; }

export function quoteTickets(startIso: string, days: number, hopper: boolean, waterPark: boolean, ages: number[]): TicketQuote {
  const base = days === 1 ? oneDayPrice('mk', startIso) : ONE_DAY.mk[tierFor(startIso)] * MULTI[Math.min(days, 10)];
  let adult = Math.round(base);
  if (hopper) adult += days === 1 ? HOPPER_1DAY : HOPPER_MULTI(days);
  if (waterPark) adult += WATER_PARK_OPTION;
  const child = Math.round(adult * CHILD_FACTOR);
  const adults = ages.filter((a) => a >= 10).length;
  const children = ages.filter((a) => a >= 3 && a < 10).length;
  const infants = ages.filter((a) => a < 3).length;
  const subtotal = adult * adults + child * children;
  const tax = Math.round(subtotal * TAX * 100) / 100;
  return { perAdult: adult, perChild: child, adults, children, infants, subtotal, tax, total: subtotal + tax, perDay: adult / days };
}

// Disney multi-day tickets must be used within a set number of days from the first day used.
export const USE_WINDOW = [0, 1, 4, 5, 7, 8, 9, 10, 11, 12, 14];

export function windowFor(days: number) { return USE_WINDOW[Math.min(days, 10)]; }

export function spanDays(dates: string[]) {
  if (dates.length < 2) return dates.length;
  const a = new Date(dates[0] + 'T12:00:00').getTime();
  const b = new Date(dates[dates.length - 1] + 'T12:00:00').getTime();
  return Math.round((b - a) / 86400000) + 1;
}

export function quotePlan(dates: string[], hopper: boolean, waterPark: boolean, ages: number[]) {
  const sorted = [...dates].sort();
  return quoteTickets(sorted[0], Math.max(1, sorted.length), hopper, waterPark, ages);
}

/** One guest's Walt Disney World ticket for exactly these park days (regular pricing). */
export function wdwRegular(dates: string[], parks: Record<string, ParkId>, hopper: boolean, waterPark: boolean) {
  const sorted = [...dates].sort();
  const n = Math.min(sorted.length, 10);
  const one = n === 1;
  let amount = one ? oneDayPrice(((parks[sorted[0]] as WdwPark) in ONE_DAY ? parks[sorted[0]] : 'mk') as WdwPark, sorted[0]) : Math.round(ONE_DAY.mk[tierFor(sorted[0])] * MULTI[n]);
  if (hopper) amount += one ? HOPPER_1DAY : HOPPER_MULTI(n);
  if (waterPark) amount += WATER_PARK_OPTION;
  return { label: `${n}-day ${hopper ? 'Park Hopper ' : ''}ticket${waterPark ? ' + Water Park' : ''}`, amount };
}
