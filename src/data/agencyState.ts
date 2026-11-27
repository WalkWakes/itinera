import { seasonLabel, type Client } from './agency';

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
}

export const AGENCY_START = '2027-03-01';
export const emptyLog = (day: string): SeasonLog => ({ label: seasonLabel(day), reviews: 0, stars: 0, earned: 0, prestige: 0, missed: 0 });

export function blankAgency(): AgencyState {
  return { name: 'My Travel Agency', started: false, day: AGENCY_START, funds: 1500, prestige: 0, upgrades: [], clients: [], reviews: [], log: emptyLog(AGENCY_START), recap: null, lastRentMonth: AGENCY_START.slice(0, 7) };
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
    clients: Array.isArray(a.clients) ? a.clients : [],
    reviews: Array.isArray(a.reviews) ? a.reviews : [],
    log: a.log && typeof a.log === 'object' ? { ...b.log, ...a.log } : b.log,
    funds: typeof a.funds === 'number' ? a.funds : b.funds,
    prestige: typeof a.prestige === 'number' ? a.prestige : 0,
  } as AgencyState;
}
