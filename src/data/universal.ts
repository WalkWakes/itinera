// Universal Orlando Resort: parks, hotels, tickets and Express Pass.
// See SOURCES.md for the published prices these are modeled on.
import type { Resort, ResortMeta } from './resorts';
import { seasonOf, isWeekendNight, type Season } from './seasons';

export type UorPark = 'usf' | 'ioa' | 'epic' | 'vb';
export const UOR_PARKS: { id: UorPark; name: string; short: string; water?: boolean }[] = [
  { id: 'usf', name: 'Universal Studios Florida', short: 'Studios' },
  { id: 'ioa', name: 'Islands of Adventure', short: 'Islands' },
  { id: 'epic', name: 'Epic Universe', short: 'Epic' },
  { id: 'vb', name: 'Volcano Bay', short: 'Volcano Bay', water: true },
];

// ---------- Hotels ----------
// Starting rates reported for 2025-26 (Universal booking engine via Orlando Informer, Travel Weekly,
// Disney Tourist Blog, Universal Hotel Tracker): Endless Summer from about $90-$100, Prime Value from about
// $109-$135, Sapphire Falls from about $222, Royal Pacific about $337, Hard Rock about $386, Portofino Bay about
// $393, Helios Grand peak about $499. Base below = value-season weeknight standard room, before 12.5% tax.
// Hard Rock, Portofino Bay and Royal Pacific include Express Unlimited at Studios and Islands (not Epic).
const EPA = 'Early Park Admission';
const XU = 'Free Express Unlimited';
const std = (sleeps = 4) => [{ id: 'std', name: 'Standard Room', sleeps, mult: 1 }];

const U = (r: Omit<Resort, 'dest' | 'resortFee'>): Resort => ({ ...r, dest: 'uor', resortFee: 0 });

export const UOR_RESORTS: Resort[] = [
  U({ id: 'u-hr', name: 'Hard Rock Hotel', category: 'Signature Collection', area: 'CityWalk', transport: ['Walk', 'Water taxi', 'Shuttle to Epic'], perks: [EPA, XU], base: 385, source: 'reported', hue: '#5E6B8C', vibe: 'Rock-star style, closest walk to the parks', parking: 42,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 5, mult: 1 }, { id: 'view', name: 'Pool View', sleeps: 5, mult: 1.15 }, { id: 'club', name: 'Club Level', sleeps: 5, mult: 1.6 }, { id: 'suite', name: 'Kids Suite', sleeps: 6, mult: 2.2 }] }),
  U({ id: 'u-pb', name: 'Loews Portofino Bay Hotel', category: 'Signature Collection', area: 'CityWalk', transport: ['Water taxi', 'Walk', 'Shuttle to Epic'], perks: [EPA, XU], base: 395, source: 'reported', hue: '#E3A73B', vibe: 'An Italian seaside village, very calm', parking: 42,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 5, mult: 1 }, { id: 'view', name: 'Bay View', sleeps: 5, mult: 1.18 }, { id: 'club', name: 'Club Level', sleeps: 5, mult: 1.55 }, { id: 'suite', name: 'Kids Suite', sleeps: 6, mult: 2.1 }] }),
  U({ id: 'u-rp', name: 'Loews Royal Pacific Resort', category: 'Signature Collection', area: 'CityWalk', transport: ['Walk', 'Water taxi', 'Shuttle to Epic'], perks: [EPA, XU], base: 340, source: 'reported', hue: '#7C8A3E', vibe: 'South Seas adventure, short walk to Islands', parking: 42,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 5, mult: 1 }, { id: 'view', name: 'Pool View', sleeps: 5, mult: 1.14 }, { id: 'club', name: 'Club Level', sleeps: 5, mult: 1.55 }, { id: 'suite', name: 'Kids Suite', sleeps: 6, mult: 2.1 }] }),
  U({ id: 'u-hg', name: 'Universal Helios Grand Hotel', category: 'Signature Collection', area: 'Epic Universe', transport: ['Walk to Epic', 'Shuttle'], perks: [EPA, 'Private entrance to Epic Universe'], base: 300, source: 'reported', hue: '#F6C945', vibe: 'Right inside Epic Universe', parking: 42,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 4, mult: 1 }, { id: 'view', name: 'Park View', sleeps: 4, mult: 1.3 }, { id: 'suite', name: 'Suite', sleeps: 6, mult: 2.2 }] }),
  U({ id: 'u-sf', name: 'Loews Sapphire Falls Resort', category: 'Preferred', area: 'CityWalk', transport: ['Walk', 'Water taxi', 'Shuttle to Epic'], perks: [EPA], base: 225, source: 'reported', hue: '#4FB3BF', vibe: 'Caribbean waterfalls and a huge pool', parking: 38,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 4, mult: 1 }, { id: 'view', name: 'Water View', sleeps: 4, mult: 1.15 }, { id: 'club', name: 'Club Level', sleeps: 4, mult: 1.5 }] }),
  U({ id: 'u-cb', name: "Universal's Cabana Bay Beach Resort", category: 'Prime Value', area: 'Volcano Bay', transport: ['Walk', 'Shuttle'], perks: [EPA, 'Walk to Volcano Bay'], base: 140, source: 'reported', hue: '#EE7D6B', vibe: 'Retro 1950s motel with a lazy river and bowling', parking: 30,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 4, mult: 1 }, { id: 'suite', name: 'Family Suite', sleeps: 6, mult: 1.55 }, { id: '2br', name: '2-Bedroom Suite', sleeps: 8, mult: 2.4 }] }),
  U({ id: 'u-av', name: "Universal's Aventura Hotel", category: 'Prime Value', area: 'Volcano Bay', transport: ['Walk', 'Shuttle'], perks: [EPA, 'Rooftop bar'], base: 135, source: 'reported', hue: '#8E9BE8', vibe: 'Modern tower with a rooftop bar', parking: 30,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 4, mult: 1 }, { id: 'kids', name: 'Kids Suite', sleeps: 5, mult: 1.6 }] }),
  U({ id: 'u-sn', name: 'Universal Stella Nova Resort', category: 'Prime Value', area: 'Epic Universe', transport: ['Walk to Epic', 'Shuttle'], perks: [EPA], base: 132, source: 'reported', hue: '#C49BFF', vibe: 'Space-age style, walk to Epic Universe', parking: 30,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 4, mult: 1 }, { id: 'suite', name: 'Family Suite', sleeps: 6, mult: 1.6 }] }),
  U({ id: 'u-tl', name: 'Universal Terra Luna Resort', category: 'Prime Value', area: 'Epic Universe', transport: ['Walk to Epic', 'Shuttle'], perks: [EPA], base: 130, source: 'reported', hue: '#5BA35A', vibe: 'Earthy and calm, near Epic Universe', parking: 30,
    rooms: [{ id: 'std', name: 'Standard Room', sleeps: 4, mult: 1 }, { id: 'suite', name: 'Family Suite', sleeps: 6, mult: 1.6 }] }),
  U({ id: 'u-esd', name: "Universal's Endless Summer Resort: Dockside Inn & Suites", category: 'Value Inn', area: 'Universal Boulevard', transport: ['Shuttle'], perks: [EPA], base: 95, source: 'reported', hue: '#5FB7D4', vibe: 'Cheapest on-site stay, big pools', parking: 29,
    rooms: [...std(4), { id: 'suite', name: '2-Bedroom Suite', sleeps: 6, mult: 1.8 }] }),
  U({ id: 'u-ess', name: "Universal's Endless Summer Resort: Surfside Inn & Suites", category: 'Value Inn', area: 'Universal Boulevard', transport: ['Shuttle'], perks: [EPA], base: 95, source: 'reported', hue: '#F2C46D', vibe: 'Beachy budget stay', parking: 29,
    rooms: [...std(4), { id: 'suite', name: '2-Bedroom Suite', sleeps: 6, mult: 1.8 }] }),
];

// Itinera's own stylized Universal map (not an official map). Ratings are Itinera's editorial scores.
export const UOR_META: Record<string, ResortMeta> = {
  'u-hr': { sqft: 375, theming: 4, pool: 4, dining: 4, x: 30, y: 24 },
  'u-pb': { sqft: 450, theming: 5, pool: 4, dining: 5, x: 14, y: 30 },
  'u-rp': { sqft: 335, theming: 4, pool: 4, dining: 4, x: 58, y: 36 },
  'u-hg': { sqft: 400, theming: 4, pool: 4, dining: 4, x: 60, y: 80 },
  'u-sf': { sqft: 321, theming: 4, pool: 5, dining: 3, x: 66, y: 46 },
  'u-cb': { sqft: 300, theming: 4, pool: 5, dining: 2, x: 34, y: 58 },
  'u-av': { sqft: 300, theming: 3, pool: 3, dining: 3, x: 26, y: 62 },
  'u-sn': { sqft: 315, theming: 3, pool: 3, dining: 2, x: 80, y: 78 },
  'u-tl': { sqft: 315, theming: 3, pool: 4, dining: 2, x: 82, y: 70 },
  'u-esd': { sqft: 310, theming: 2, pool: 4, dining: 2, x: 48, y: 64 },
  'u-ess': { sqft: 310, theming: 2, pool: 3, dining: 2, x: 52, y: 70 },
};

export const UOR_PINS: Record<UorPark | 'cw', { name: string; x: number; y: number; color: string }> = {
  usf: { name: 'Universal Studios', x: 22, y: 42, color: '#4FB3BF' },
  ioa: { name: 'Islands of Adventure', x: 46, y: 22, color: '#EE7D6B' },
  cw: { name: 'CityWalk', x: 38, y: 36, color: '#F6C945' },
  vb: { name: 'Volcano Bay', x: 34, y: 72, color: '#5BA35A' },
  epic: { name: 'Epic Universe', x: 70, y: 84, color: '#C49BFF' },
};

/** Door-to-gate minutes at Universal. CityWalk hotels walk or take a boat; Epic needs a shuttle unless you're next door. */
export function uorMinutes(r: Resort, park: UorPark) {
  const m = UOR_META[r.id];
  if (!m) return 25;
  const p = UOR_PINS[park];
  const near = r.area === 'CityWalk';
  if (park === 'epic') return r.area === 'Epic Universe' ? (r.id === 'u-hg' ? 4 : 10) : 22 + Math.round(Math.hypot(m.x - p.x, m.y - p.y) * 0.1);
  if (park === 'vb') return r.id === 'u-cb' || r.id === 'u-av' ? 8 : 15 + Math.round(Math.hypot(m.x - p.x, m.y - p.y) * 0.1);
  if (near) return r.transport.includes('Walk') ? 8 + Math.round(Math.hypot(m.x - p.x, m.y - p.y) * 0.12) : 12;
  if (r.area === 'Volcano Bay') return 16;
  return 22;
}

// ---------- Tickets ----------
// Official date-based ranges (via resellers and Universal): 1-day 1-park base from about $119-$142,
// 1-day park-to-park from about $180-$191, 1-day Epic Universe from about $139-$157, 3-day base from about
// $362 before tax, 3-day park-to-park about $389, 5-day park-to-park about $406. 1- and 2-day tickets
// don't include Epic Universe; 3+ day tickets do. Daily values between those are modeled by season.
const TIER: Record<Season, number> = { value: 0, regular: 1, summer: 2, peak: 3, holiday: 4 };
const BASE_1DAY = [119, 139, 159, 179, 194];
const EPIC_1DAY = [139, 159, 179, 199, 214];
const VB_1DAY = [80, 85, 95, 105, 105];
const MULTI = [0, 1, 1.8, 3.04, 3.12, 3.2, 3.28, 3.36];
const P2P_ADD = (days: number) => (days === 1 ? 60 : days === 2 ? 55 : 30);
export const VB_ADDON = 75;
export const UOR_CHILD = 0.96;

const tierFor = (iso: string) => {
  let t = TIER[seasonOf(iso)];
  if (t < 3 && isWeekendNight(iso)) t += 1;
  return t;
};
export const uorOneDay = (park: UorPark, iso: string) => (park === 'epic' ? EPIC_1DAY : park === 'vb' ? VB_1DAY : BASE_1DAY)[tierFor(iso)];

export interface UorTicketLine { label: string; amount: number; }

/** Cheapest regular ticket combo for one guest covering these park days. */
export function uorRegular(days: { date: string; park: UorPark }[], p2p: boolean): UorTicketLine[] {
  const theme = days.filter((d) => d.park !== 'vb');
  const water = days.filter((d) => d.park === 'vb');
  const lines: UorTicketLine[] = [];
  const start = theme[0]?.date ?? days[0]?.date;
  if (theme.length >= 3) {
    const n = Math.min(theme.length, 7);
    lines.push({ label: `${n}-day ${p2p ? 'park-to-park' : 'base'} ticket (includes Epic Universe)`, amount: Math.round(BASE_1DAY[tierFor(start)] * MULTI[n] + (p2p ? P2P_ADD(n) : 0)) });
    if (water.length) lines.push({ label: 'Volcano Bay add-on', amount: VB_ADDON });
  } else {
    const classic = theme.filter((d) => d.park !== 'epic');
    const epic = theme.filter((d) => d.park === 'epic');
    if (classic.length) {
      const n = classic.length;
      lines.push({ label: `${n}-day ${p2p ? 'park-to-park' : 'base'} ticket`, amount: Math.round(BASE_1DAY[tierFor(classic[0].date)] * MULTI[n] + (p2p ? P2P_ADD(n) : 0)) });
    }
    epic.forEach((d) => lines.push({ label: '1-day Epic Universe ticket', amount: uorOneDay('epic', d.date) - (classic.length ? 15 : 0) }));
    water.forEach((d) => lines.push({ label: '1-day Volcano Bay ticket', amount: uorOneDay('vb', d.date) }));
  }
  return lines;
}

/**
 * Florida resident deals (2026 offers, modeled to continue in 2027, not valid in holiday weeks):
 * Special 3-Day ticket $255 (one park per day, includes Epic), 3-Day with park-to-park $285 (2 park-to-park days
 * + 1 Epic day), 2-Park Unlimited Days park-to-park $199 (Studios and Islands only), $25 off 1-day Epic.
 */
export function uorFlorida(days: { date: string; park: UorPark }[], p2p: boolean): UorTicketLine[] | null {
  if (days.some((d) => seasonOf(d.date) === 'holiday')) return null;
  const theme = days.filter((d) => d.park !== 'vb');
  const water = days.filter((d) => d.park === 'vb');
  const epic = theme.filter((d) => d.park === 'epic');
  const classic = theme.filter((d) => d.park !== 'epic');
  const vb = water.map(() => ({ label: '1-day Volcano Bay ticket', amount: uorOneDay('vb', water[0].date) }));
  const options: UorTicketLine[][] = [];
  if (theme.length <= 3 && !p2p) options.push([{ label: 'FL resident Special 3-Day ticket', amount: 255 }, ...vb]);
  if (theme.length <= 3 && epic.length <= 1) options.push([{ label: 'FL resident 3-Day park-to-park + Epic', amount: 285 }, ...vb]);
  if (classic.length) options.push([{ label: 'FL resident 2-Park Unlimited Days (park-to-park)', amount: 199 }, ...epic.map((d) => ({ label: 'FL resident 1-day Epic Universe', amount: uorOneDay('epic', d.date) - 25 })), ...vb]);
  if (!classic.length && epic.length) options.push([...epic.map((d) => ({ label: 'FL resident 1-day Epic Universe', amount: uorOneDay('epic', d.date) - 25 })), ...vb]);
  if (!options.length) return null;
  const sum = (l: UorTicketLine[]) => l.reduce((n, x) => n + x.amount, 0);
  return options.sort((a, b) => sum(a) - sum(b))[0];
}

// ---------- Express Pass ----------
// Published 2026 ranges: Studios $110-$230 a day, Islands $120-$240 a day, Epic $190-$360 a day (once per ride).
// Express Unlimited (Studios/Islands only) modeled about $45 more.
const EXPRESS: Record<'usf' | 'ioa' | 'epic', number[]> = {
  usf: [110, 140, 170, 210, 230],
  ioa: [120, 150, 180, 220, 240],
  epic: [190, 230, 270, 330, 360],
};
export type ExpressKind = 'standard' | 'unlimited';
export function expressPrice(park: UorPark, iso: string, kind: ExpressKind) {
  if (park === 'vb') return 0;
  return EXPRESS[park][tierFor(iso)] + (kind === 'unlimited' && park !== 'epic' ? 45 : 0);
}
export const hotelIncludesExpress = (r: Resort | null, park: UorPark) => !!r && r.perks.includes(XU) && (park === 'usf' || park === 'ioa');
