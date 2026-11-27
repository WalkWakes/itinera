// Save compatibility. Every save, from any version, passes through these functions on load and import.
// Rules: never delete unknown fields (a newer version may have written them), fill anything missing with a
// default, and convert old shapes to new ones. Bump SAVE_SCHEMA when the shape changes and add a step below.
import type { Trip, SaveSlot, Settings, Guest, TicketPlan } from './store';
import { normalizeAgency } from '../data/agencyState';

export const SAVE_SCHEMA = 5;

/** What a brand-new Career starts with. */
export const STARTING_UNLOCKS = ['resort:asmo', 'park:mk', 'tickets:2', 'origin:LOCAL', 'origin:ATL', 'resort:u-esd', 'park:usf'];

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown, d: string) => (typeof v === 'string' ? v : d);
const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const bool = (v: unknown, d: boolean) => (typeof v === 'boolean' ? v : d);
const arr = <T>(v: unknown, map: (x: unknown) => T | null): T[] => (Array.isArray(v) ? v.map(map).filter((x): x is T => x !== null) : []);
const rid = () => Math.random().toString(36).slice(2, 10);

function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function normalizeGuest(v: unknown): Guest | null {
  const g = obj(v);
  return { ...g, id: str(g.id, rid()), name: str(g.name, 'Guest'), age: Math.max(0, Math.min(120, num(g.age, 30))) } as Guest;
}

function normalizeTicket(v: unknown, checkIn: string): TicketPlan | null {
  if (!v || typeof v !== 'object') return null;
  const t = obj(v);
  let dates = arr(t.dates, (x) => (typeof x === 'string' ? x : null));
  // v0.1 stored only a day count; spread it across the first days of the trip.
  if (!dates.length && typeof t.days === 'number') dates = Array.from({ length: t.days }, (_, i) => addDays(checkIn, i));
  if (!dates.length) return null;
  const parks = obj(t.parks) as TicketPlan['parks'];
  return { ...t, dates: [...new Set(dates)].sort(), parks, hopper: bool(t.hopper, false), waterPark: bool(t.waterPark, false), express: obj(t.express) as TicketPlan['express'] } as TicketPlan;
}

export function normalizeTrip(v: unknown): Trip {
  const t = obj(v);
  const checkIn = str(t.checkIn, '2027-03-08');
  const oldMode = str(t.mode, '');
  const kind = (['sandbox', 'career', 'scenario', 'client'].includes(str(t.kind, '')) ? t.kind : oldMode === 'scenario' ? 'scenario' : 'sandbox') as Trip['kind'];
  const guests = arr(t.guests, normalizeGuest);
  return {
    ...t,
    id: str(t.id, rid()),
    name: str(t.name, 'My trip'),
    createdAt: num(t.createdAt, Date.now()),
    updatedAt: num(t.updatedAt, Date.now()),
    kind,
    scenarioId: typeof t.scenarioId === 'string' ? t.scenarioId : null,
    clientId: typeof t.clientId === 'string' ? t.clientId : null,
    destination: t.destination === 'uor' ? 'uor' : 'wdw',
    depth: t.depth === 'simulation' ? 'simulation' : 'overview',
    homeCity: str(t.homeCity, 'ATL'),
    arriveAirport: t.arriveAirport === 'SFB' ? 'SFB' : 'MCO',
    checkIn,
    nights: Math.max(1, Math.min(14, num(t.nights, 5))),
    budget: t.budget === null ? null : num(t.budget, 7000),
    guests: guests.length ? guests : [{ id: rid(), name: 'Adult 1', age: 35 }],
    // v0.1 had one round-trip `flightId`; flight ids changed in v0.2, so it can't be carried over.
    outboundId: typeof t.outboundId === 'string' ? t.outboundId : null,
    returnId: typeof t.returnId === 'string' ? t.returnId : null,
    cabin: (['basic', 'main', 'comfort', 'first'].includes(str(t.cabin, '')) ? t.cabin : 'main') as Trip['cabin'],
    bags: Math.max(0, num(t.bags, 2)),
    transport: typeof t.transport === 'string' ? t.transport : null,
    resortId: typeof t.resortId === 'string' ? t.resortId : null,
    roomId: typeof t.roomId === 'string' ? t.roomId : null,
    ticket: normalizeTicket(t.ticket, checkIn),
    flResident: bool(t.flResident, false),
    passes: obj(t.passes) as Trip['passes'],
    done: bool(t.done, false),
    result: t.result && typeof t.result === 'object' ? (t.result as Trip['result']) : null,
  } as Trip;
}

export function normalizeSave(v: unknown): SaveSlot {
  const s = obj(v);
  const stats = obj(s.stats);
  const unlocks = arr(s.unlocks, (x) => (typeof x === 'string' ? x : null));
  return {
    ...s,
    schema: SAVE_SCHEMA,
    id: str(s.id, rid()),
    name: str(s.name, 'Save'),
    createdAt: num(s.createdAt, Date.now()),
    lastPlayed: num(s.lastPlayed, num(s.createdAt, Date.now())),
    color: str(s.color, '#5BA35A'),
    trips: arr(s.trips, (x) => normalizeTrip(x)),
    xp: Math.max(0, num(s.xp, 0)),
    points: Math.max(0, num(s.points, 0)),
    unlocks: [...new Set([...STARTING_UNLOCKS, ...unlocks])],
    achievements: arr(s.achievements, (x) => (typeof x === 'string' ? x : null)),
    scenarioStars: obj(s.scenarioStars) as Record<string, number>,
    agency: normalizeAgency(s.agency),
    stats: {
      ...stats,
      tripsBooked: num(stats.tripsBooked, 0),
      themesTried: arr(stats.themesTried, (x) => (typeof x === 'string' ? x : null)),
      spent: num(stats.spent, 0),
      purchases: num(stats.purchases, 0),
    },
  } as SaveSlot;
}

export function normalizeSettings(v: unknown): Settings {
  const s = obj(v);
  return {
    ...s,
    theme: str(s.theme, 'meadow'),
    sfx: num(s.sfx, 0.6),
    music: num(s.music, 0.35),
    ambient: str(s.ambient, 'off'),
    reduceMotion: bool(s.reduceMotion, false),
    difficulty: s.difficulty === 'advanced' ? 'advanced' : 'basic',
    hints: bool(s.hints, true),
    toursSeen: arr(s.toursSeen, (x) => (typeof x === 'string' ? x : null)),
    fullscreen: bool(s.fullscreen, false),
    debug: bool(s.debug, false),
    installedPacks: [...new Set(['wdw', 'uor', ...arr(s.installedPacks, (x) => (typeof x === 'string' ? x : null))])],
  } as Settings;
}
