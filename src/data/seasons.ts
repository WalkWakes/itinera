// 2027 Walt Disney World demand seasons, used for resort rates and ticket tiers.
// Ranges follow Disney's usual calendar pattern (holiday weeks, spring break, summer, fall value).
export type Season = 'value' | 'regular' | 'summer' | 'peak' | 'holiday';

export const SEASON_LABEL: Record<Season, string> = {
  value: 'Value season', regular: 'Regular season', summer: 'Summer', peak: 'Peak season', holiday: 'Holiday season',
};

const RANGES: [string, string, Season][] = [
  ['2026-12-18', '2027-01-02', 'holiday'],
  ['2027-01-03', '2027-02-11', 'value'],
  ['2027-02-12', '2027-02-20', 'peak'],
  ['2027-02-21', '2027-03-05', 'regular'],
  ['2027-03-06', '2027-04-10', 'peak'],
  ['2027-04-11', '2027-06-04', 'regular'],
  ['2027-06-05', '2027-08-14', 'summer'],
  ['2027-08-15', '2027-09-30', 'value'],
  ['2027-10-01', '2027-11-19', 'regular'],
  ['2027-11-20', '2027-11-27', 'peak'],
  ['2027-11-28', '2027-12-17', 'regular'],
  ['2027-12-18', '2027-12-31', 'holiday'],
];

export const MIN_DATE = '2026-12-01';
export const MAX_DATE = '2027-12-31';

export function seasonOf(iso: string): Season {
  for (const [a, b, s] of RANGES) if (iso >= a && iso <= b) return s;
  return 'regular';
}

export function isWeekendNight(iso: string) {
  const d = new Date(iso + 'T12:00:00').getDay();
  return d === 5 || d === 6; // Fri, Sat nights
}

export function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export function nightsList(checkIn: string, nights: number) {
  return Array.from({ length: nights }, (_, i) => addDays(checkIn, i));
}

export function fmtDate(iso: string, opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', opts);
}
