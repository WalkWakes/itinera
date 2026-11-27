import { RESORTS, type Category } from './resorts';
import { ORIGINS } from './travel';

export type UnlockKind = 'resort' | 'park' | 'tickets' | 'feature' | 'origin' | 'cabin';
export interface Unlock { id: string; kind: UnlockKind; label: string; cost: number | null; requires?: string; blurb?: string; }

const RESORT_COST: Record<Category, number> = {
  Value: 120, 'Disney Springs Area': 90, Campground: 160, Moderate: 260, Partner: 380, Deluxe: 520, 'Deluxe Villa': 600,
};

const PARK_NAME: Record<string, string> = { mk: 'Magic Kingdom', epcot: 'EPCOT', dhs: "Hollywood Studios", ak: 'Animal Kingdom' };

export const UNLOCKS: Unlock[] = [
  // Parks and big features come from scenario milestones only (cost null).
  ...['epcot', 'dhs', 'ak'].map((p) => ({ id: `park:${p}`, kind: 'park' as const, label: PARK_NAME[p], cost: null, blurb: 'Earned from Scenario milestones' })),
  { id: 'feature:hopper', kind: 'feature', label: 'Park Hopper', cost: null, blurb: 'Earned from Scenario milestones' },
  { id: 'feature:waterpark', kind: 'feature', label: 'Water Park and Sports', cost: null, blurb: 'Earned from Scenario milestones' },
  // Shop items.
  ...Array.from({ length: 8 }, (_, i) => i + 3).map((n) => ({ id: `tickets:${n}`, kind: 'tickets' as const, label: `${n}-day tickets`, cost: 60 + (n - 3) * 20, requires: `tickets:${n - 1}` })),
  ...RESORTS.map((r) => ({ id: `resort:${r.id}`, kind: 'resort' as const, label: r.name, cost: RESORT_COST[r.category], blurb: r.category })),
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
