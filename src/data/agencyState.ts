import { seasonLabel, type Client } from './agency';

/** Something scheduled to happen later: a past client calling back, or someone they told about you. */
export interface Pending { kind: 'return' | 'referral'; fromId: string; day: string; }
export interface Review { clientId: string; family: string; stars: number; quote: string; by: string; day: string; vip: boolean; }
export interface SeasonLog { label: string; reviews: number; stars: number; earned: number; prestige: number; missed: number; }
export interface AgencyState {
  name: string;
  started: boolean;
  day: string;
  funds: number;
  prestige: number;
  upgrades: string[];
  clients: Client[];
  reviews: Review[];
  log: SeasonLog;
  recap: SeasonLog | null;
  lastRentMonth: string;
  pending: Pending[];
}

export const AGENCY_START = '2027-03-01';
export const emptyLog = (day: string): SeasonLog => ({ label: seasonLabel(day), reviews: 0, stars: 0, earned: 0, prestige: 0, missed: 0 });

export function blankAgency(): AgencyState {
  return { name: 'My Travel Agency', started: false, day: AGENCY_START, funds: 1500, prestige: 0, upgrades: [], clients: [], reviews: [], log: emptyLog(AGENCY_START), recap: null, lastRentMonth: AGENCY_START.slice(0, 7), pending: [] };
}

/** Fill in anything missing so agencies from any version load. */
export function normalizeAgency(v: unknown): AgencyState {
  const b = blankAgency();
  if (!v || typeof v !== 'object') return b;
  const a = v as Partial<AgencyState>;
  return {
    ...b,
    ...a,
    upgrades: Array.isArray(a.upgrades) ? a.upgrades : [],
    clients: Array.isArray(a.clients) ? a.clients.map(normalizeClient) : [],
    pending: Array.isArray(a.pending) ? a.pending.filter((p) => p && typeof p === 'object' && typeof p.day === 'string' && typeof p.fromId === 'string') : [],
    reviews: Array.isArray(a.reviews) ? a.reviews : [],
    log: a.log && typeof a.log === 'object' ? { ...b.log, ...a.log } : b.log,
    funds: typeof a.funds === 'number' ? a.funds : b.funds,
    prestige: typeof a.prestige === 'number' ? a.prestige : 0,
  } as AgencyState;
}

/** v0.5 added personalities, occasions, clashes and repeat clients. Older clients get neutral defaults. */
function normalizeClient(v: Client): Client {
  const c = (v && typeof v === 'object' ? v : {}) as Partial<Client>;
  const p = (c.persona && typeof c.persona === 'object' ? c.persona : {}) as Partial<Client['persona']>;
  return {
    ...(c as Client),
    persona: { temper: p.temper === 'easygoing' || p.temper === 'picky' ? p.temper : 'normal', lens: p.lens === 'value' || p.lens === 'comfort' || p.lens === 'smooth' ? p.lens : 'magic' },
    story: c.story && typeof c.story === 'object' && Array.isArray(c.story.moment) ? c.story : null,
    clash: c.clash && typeof c.clash === 'object' && c.clash.a && c.clash.b ? c.clash : null,
    returning: c.returning && typeof c.returning === 'object' ? c.returning : null,
    referredBy: typeof c.referredBy === 'string' ? c.referredBy : null,
    asked: Array.isArray(c.asked) ? c.asked : [],
    revealed: Array.isArray(c.revealed) ? c.revealed : [],
    chat: Array.isArray(c.chat) ? c.chat : [],
  };
}
