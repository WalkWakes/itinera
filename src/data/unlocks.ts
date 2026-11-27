import { RESORTS, type Category } from './resorts';
import { ORIGINS } from './travel';

export type UnlockKind = 'resort' | 'park' | 'tickets' | 'feature' | 'origin' | 'cabin';
export interface Unlock { id: string; kind: UnlockKind; label: string; cost: number | null; requires?: string; blurb?: string; }

const RESORT_COST: Record<Category, number> = {
  Value: 120, 'Disney Springs Area': 90, Campground: 160, Moderate: 260, Partner: 380, Deluxe: 520, 'Deluxe Villa': 600,
  'Value Inn': 90, 'Prime Value': 140, Preferred: 280, 'Signature Collection': 520,
};

const PARK_NAME: Record<string, string> = { mk: 'Magic Kingdom', epcot: 'EPCOT', dhs: 'Hollywood Studios', ak: 'Animal Kingdom', ioa: 'Islands of Adventure', epic: 'Epic Universe', vb: 'Volcano Bay' };
const PARK_COST: Record<string, number> = { epcot: 300, dhs: 350, ak: 300, ioa: 300, epic: 450, vb: 200 };

export const UNLOCKS: Unlock[] = [
  ...Object.keys(PARK_COST).map((p) => ({ id: `park:${p}`, kind: 'park' as const, label: PARK_NAME[p], cost: PARK_COST[p], blurb: ['ioa', 'epic', 'vb'].includes(p) ? 'Universal Orlando' : 'Walt Disney World' })),
  { id: 'feature:hopper', kind: 'feature', label: 'Disney Park Hopper', cost: 250 },
  { id: 'feature:waterpark', kind: 'feature', label: 'Disney Water Park and Sports', cost: 200 },
  { id: 'feature:p2p', kind: 'feature', label: 'Universal Park-to-Park', cost: 220 },
  { id: 'feature:express', kind: 'feature', label: 'Universal Express Pass', cost: 260 },
  // Shop items.
  ...Array.from({ length: 8 }, (_, i) => i + 3).map((n) => ({ id: `tickets:${n}`, kind: 'tickets' as const, label: `${n}-day tickets`, cost: 60 + (n - 3) * 20, requires: `tickets:${n - 1}` })),
  ...RESORTS.map((r) => ({ id: `resort:${r.id}`, kind: 'resort' as const, label: r.name, cost: RESORT_COST[r.category], blurb: `${r.dest === 'uor' ? 'Universal' : 'Disney'} · ${r.category}` })),
  ...ORIGINS.filter((o) => o.code !== 'LOCAL' && o.code !== 'ATL').map((o) => ({ id: `origin:${o.code}`, kind: 'origin' as const, label: `${o.city} (${o.code})`, cost: 50 })),
  { id: 'cabin:comfort', kind: 'cabin', label: 'Extra legroom seats', cost: 120 },
  { id: 'cabin:first', kind: 'cabin', label: 'First class', cost: 300, requires: 'cabin:comfort' },
];

export const unlockById = (id: string) => UNLOCKS.find((u) => u.id === id);

/** Sandbox and Scenario trips use everything; only Career trips check unlocks. */
export function isUnlocked(unlocks: string[], id: string, career: boolean) {
  if (!career) return true;
  if (id === 'cabin:basic' || id === 'cabin:main') return true;
  return unlocks.includes(id);
}

export function maxTicketDays(unlocks: string[], career: boolean) {
  if (!career) return 10;
  let n = 2;
  while (n < 10 && unlocks.includes(`tickets:${n + 1}`)) n++;
  return n;
}
