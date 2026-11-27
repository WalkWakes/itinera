// Annual passes and Florida resident rules for both resorts. See SOURCES.md.
import { seasonOf } from './seasons';
import type { DestId } from './resorts';

export interface PassDef {
  id: string;
  dest: DestId;
  name: string;
  price: number;        // before tax
  flOnly: boolean;
  covers: string[];     // parks it gets you into
  roomDiscount: number; // modeled typical passholder room discount
  blurb: string;
  blocked: (iso: string) => boolean;
  source: 'official' | 'est';
}

const dow = (iso: string) => new Date(iso + 'T12:00:00').getDay();
const weekend = (iso: string) => dow(iso) === 0 || dow(iso) === 6;
const thanksgivingWeek = (iso: string) => iso >= '2027-11-20' && iso <= '2027-11-27';
const s = seasonOf;

// Walt Disney World prices from October 6, 2026: Incredi-Pass $1,749, Sorcerer $1,139, Pirate $909, Pixie Dust $499.
// Sorcerer, Pirate and Pixie Dust are for Florida residents (Sorcerer also DVC members). Blockouts are simplified.
const WDW = ['mk', 'epcot', 'dhs', 'ak'];
// Universal renamed its passes in December 2026 (Premier→Platinum, Preferred→Gold, Power→Silver, Seasonal→Bronze).
// Pre-rename 2-park prices: Seasonal $424.99, Power $474.99, Preferred $629.99. Florida passes start at $329.99, and
// passes with Epic Universe start at $449.99 (about $120 more). Platinum is modeled to include Volcano Bay.
const UOR = ['usf', 'ioa'];

export const PASSES: PassDef[] = [
  { id: 'w-incredi', dest: 'wdw', name: 'Disney Incredi-Pass', price: 1749, flOnly: false, covers: WDW, roomDiscount: 0.2, source: 'official', blurb: 'No blockout dates. Open to everyone.', blocked: () => false },
  { id: 'w-sorcerer', dest: 'wdw', name: 'Disney Sorcerer Pass', price: 1139, flOnly: true, covers: WDW, roomDiscount: 0.2, source: 'official', blurb: 'Blocked Thanksgiving and Christmas weeks.', blocked: (d) => s(d) === 'holiday' || thanksgivingWeek(d) },
  { id: 'w-pirate', dest: 'wdw', name: 'Disney Pirate Pass', price: 909, flOnly: true, covers: WDW, roomDiscount: 0.2, source: 'official', blurb: 'Blocked during holidays and busy breaks.', blocked: (d) => s(d) === 'holiday' || s(d) === 'peak' },
  { id: 'w-pixie', dest: 'wdw', name: 'Disney Pixie Dust Pass', price: 499, flOnly: true, covers: WDW, roomDiscount: 0.2, source: 'official', blurb: 'Weekdays only, no holidays or breaks.', blocked: (d) => weekend(d) || s(d) === 'holiday' || s(d) === 'peak' },
  { id: 'u-platinum', dest: 'uor', name: 'Universal Platinum Pass', price: 899.99, flOnly: false, covers: [...UOR, 'vb'], roomDiscount: 0.3, source: 'est', blurb: 'No blockouts. Includes Volcano Bay.', blocked: () => false },
  { id: 'u-platinum-epic', dest: 'uor', name: 'Universal Platinum Pass + Epic', price: 1019.99, flOnly: false, covers: [...UOR, 'vb', 'epic'], roomDiscount: 0.3, source: 'est', blurb: 'No blockouts. All four parks (Epic needs a reservation).', blocked: () => false },
  { id: 'u-gold', dest: 'uor', name: 'Universal Gold Pass', price: 629.99, flOnly: false, covers: UOR, roomDiscount: 0.25, source: 'official', blurb: 'No blockouts at Studios and Islands.', blocked: () => false },
  { id: 'u-gold-epic', dest: 'uor', name: 'Universal Gold Pass + Epic', price: 749.99, flOnly: false, covers: [...UOR, 'epic'], roomDiscount: 0.25, source: 'est', blurb: 'No blockouts, adds Epic Universe.', blocked: () => false },
  { id: 'u-silver', dest: 'uor', name: 'Universal Silver Pass', price: 474.99, flOnly: false, covers: UOR, roomDiscount: 0.15, source: 'official', blurb: 'Blocked on holidays and peak summer.', blocked: (d) => s(d) === 'holiday' || (s(d) === 'summer' && d.slice(5, 7) === '07') },
  { id: 'u-bronze', dest: 'uor', name: 'Universal Bronze Pass', price: 329.99, flOnly: true, covers: UOR, roomDiscount: 0.1, source: 'official', blurb: 'Florida only. Blocked holidays, spring break and summer.', blocked: (d) => ['holiday', 'peak', 'summer'].includes(s(d)) },
  { id: 'u-bronze-epic', dest: 'uor', name: 'Universal Bronze Pass + Epic', price: 449.99, flOnly: true, covers: [...UOR, 'epic'], roomDiscount: 0.1, source: 'official', blurb: 'Florida only, adds Epic Universe.', blocked: (d) => ['holiday', 'peak', 'summer'].includes(s(d)) },
];

export const passById = (id: string | null | undefined) => PASSES.find((p) => p.id === id) ?? null;
export const passesFor = (dest: DestId) => PASSES.filter((p) => p.dest === dest);

/**
 * Florida resident room discounts (modeled on 2026 offers): Disney up to 35% off for 4+ nights and 30% for
 * shorter stays on most nights May-Oct; Universal up to 35% off. Itinera uses 30%/25% at Disney-owned resorts and
 * 30% at Universal hotels, not valid in holiday weeks (Disney also excludes peak weeks).
 */
export function floridaRoomDiscount(dest: DestId, category: string, nights: number, checkIn: string) {
  const season = s(checkIn);
  if (season === 'holiday') return 0;
  if (dest === 'uor') return 0.3;
  if (season === 'peak') return 0;
  if (!['Value', 'Moderate', 'Deluxe', 'Deluxe Villa', 'Campground'].includes(category)) return 0;
  return nights >= 4 ? 0.3 : 0.25;
}

export function passRoomDiscount(pass: PassDef, category: string, checkIn: string) {
  const season = s(checkIn);
  if (season === 'holiday') return 0;
  if (pass.dest === 'wdw' && (season === 'peak' || !['Value', 'Moderate', 'Deluxe', 'Deluxe Villa', 'Campground'].includes(category))) return 0;
  return pass.roomDiscount;
}

/**
 * Disney Florida resident tickets (2026 offers, modeled for 2027 outside holiday weeks): 2-day $219, 3-day $239,
 * 4-day $259, one park per day; Park Hopper Plus about $53 more.
 */
export const WDW_FL_PRICES: Record<number, number> = { 2: 219, 3: 239, 4: 259 };
export const WDW_FL_HOPPER = 53;
