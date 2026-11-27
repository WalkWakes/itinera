import { activeSave, useStore, uid, type Trip } from '../state/store';
import {
  WANTS, QUESTIONS, SEASONS, featuredToClient, generateClient, prestigeTier, seasonLabel, rng,
  type Client, type QuestionId, type WantId, type Member,
} from '../data/agency';
import { contextOf } from '../data/scenarios';
import { RESORT_META, travelMinutes } from '../data/resorts';
import { PARKS, type ParkId } from '../data/tickets';
import { UOR_PARKS } from '../data/universal';
import { hotelIncludesExpress, type UorPark } from '../data/universal';
import { addDays, fmtDate, seasonOf } from '../data/seasons';
import { roomsNeeded, checkOut } from './cost';
import { dot, useFx } from './fx';
import { play } from '../audio/sound';
import { checkAchievements } from './progress';

import { blankAgency, emptyLog, AGENCY_START, type AgencyState, type Review, type SeasonLog } from '../data/agencyState';
export { blankAgency, AGENCY_START };
export type { AgencyState, Review, SeasonLog };

export function reputation(a: AgencyState): number | null {
  const last = a.reviews.slice(-8);
  if (!last.length) return null;
  return Math.round((last.reduce((n, r) => n + r.stars, 0) / last.length) * 10) / 10;
}

const relaxed = () => useStore.getState().settings.difficulty !== 'advanced';
const agency = () => activeSave().agency;
const setAgency = (fn: (a: AgencyState) => Partial<AgencyState>) => useStore.getState().patchSave((s) => ({ agency: { ...s.agency, ...fn(s.agency) } }));
const setClient = (id: string, p: Partial<Client>) => setAgency((a) => ({ clients: a.clients.map((c) => (c.id === id ? { ...c, ...p } : c)) }));
export const clientById = (id: string | null) => agency().clients.find((c) => c.id === id) ?? null;

function arrivalsFor(a: AgencyState, day: string): Client[] {
  const out: Client[] = [];
  for (const s of SEASONS) for (const f of s.featured) if (f.arrived === day && !a.clients.some((c) => c.id === f.id)) out.push(featuredToClient(f));
  const rep = reputation(a);
  const struggling = rep !== null && rep < 2.5 && a.reviews.length >= 3;
  const r = rng(`${activeSave().id}-${day}`);
  const phone = a.upgrades.includes('phone');
  let p = 0.34 + (rep ?? 3) * 0.04 + (phone ? 0.2 : 0) - (struggling ? 0.18 : 0);
  const open = a.clients.filter((c) => c.status === 'inbox').length + out.length;
  for (let i = 0; i < (phone ? 2 : 1) && open + i < 5; i++) {
    const avoid = [...a.clients.filter((c) => ['inbox', 'talking', 'planning'].includes(c.status)).map((c) => c.family), ...out.map((c) => c.family)];
    const dests = useStore.getState().settings.installedPacks.filter((d): d is 'wdw' | 'uor' => d === 'wdw' || d === 'uor');
    if (r() < p) out.push(generateClient(`${activeSave().id}-${day}-${i}`, day, a.prestige, rep ?? 3, a.upgrades, avoid, dests.length ? dests : ['wdw']));
    p *= 0.5;
  }
  return out;
}

export function startAgency(name: string) {
  setAgency((a) => ({ name: name.trim() || 'My Travel Agency', started: true, clients: [...a.clients, ...arrivalsFor(a, a.day)] }));
  play('success');
  checkAchievements();
}

/** Move the calendar forward one day: expire old requests, pay rent, bring in new clients, close seasons. */
export function nextDay() {
  const a = agency();
  const day = addDays(a.day, 1);
  let missed = 0;
  const clients = a.clients.map((c) => {
    if (c.status === 'inbox' && c.deadline < day) { missed++; return { ...c, status: 'left' as const }; }
    return c;
  });
  let funds = a.funds;
  let prestige = a.prestige;
  let lastRentMonth = a.lastRentMonth;
  const month = day.slice(0, 7);
  let rentPaid = 0;
  if (month !== a.lastRentMonth) {
    lastRentMonth = month;
    if (!relaxed()) { rentPaid = prestigeTier(a.prestige).rent; funds -= rentPaid; }
  }
  if (missed && !relaxed()) prestige = Math.max(0, prestige - missed * 15);
  let log = { ...a.log, missed: a.log.missed + missed };
  let recap = a.recap;
  if (seasonLabel(day) !== a.log.label) { recap = log; log = emptyLog(day); }
  const next = { ...a, clients, funds, prestige, lastRentMonth, log, recap, day };
  const arrivals = arrivalsFor(next, day);
  setAgency(() => ({ ...next, clients: [...clients, ...arrivals] }));
  play('whoosh');
  if (rentPaid) dot(funds < 0 ? 'worried' : 'curious', `Rent day: ${rentPaid.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} paid for the office.${funds < 0 ? " We're in the red!" : ''}`);
  else if (missed) dot('worried', `${missed} client${missed > 1 ? 's' : ''} gave up waiting and went to another agency.`);
  else if (arrivals.length) { dot('excited', arrivals.some((c) => c.featured) ? 'A featured client is calling!' : `${arrivals.length} new client${arrivals.length > 1 ? 's' : ''} in the inbox.`); play('pop'); }
  else dot('sleepy', 'A quiet day at the office.');
}

export const maxQuestions = (a: AgencyState) => 3 + (a.upgrades.includes('training') ? 1 : 0);

const PREFIX = { cheery: 'Oh! ', blunt: '', anxious: 'Hmm, okay... ', fancy: 'Well. ' };

/** Ask a question: reveals wants and returns the client's reply. */
export function ask(c: Client, q: QuestionId): string {
  const known = new Set(c.revealed);
  let reveal: { m: Member; w: WantId }[] = [];
  let extra = '';
  if (q === 'dislikes') {
    const all = c.members.flatMap((m) => m.wants.map((w) => ({ m, w: w.id, weight: w.w }))).filter((x) => !known.has(`${x.m.id}:${x.w}`)).sort((a, b) => b.weight - a.weight);
    reveal = all.slice(0, 1).map(({ m, w }) => ({ m, w }));
    if (reveal.length) extra = 'If we get this wrong, the whole trip is ruined: ';
  } else if (q === 'kids') {
    const kids = c.members.filter((m) => m.age < 18);
    if (!kids.length) return `${PREFIX[c.voice]}No kids on this trip! It's just us grown-ups.`;
    reveal = kids.flatMap((m) => m.wants.map((w) => ({ m, w: w.id })));
    extra = kids.map((k) => `${k.name} is ${k.age}.`).join(' ') + ' ';
  } else {
    reveal = c.members.flatMap((m) => m.wants.filter((w) => WANTS[w.id].q === q).map((w) => ({ m, w: w.id })));
  }
  if (q === 'budget') extra += c.softBudget ? `We could stretch a little past $${c.budget.toLocaleString()} if it's really worth it. ` : `$${c.budget.toLocaleString()} is a hard limit. Not a penny more. `;
  const newOnes = reveal.filter((x) => !known.has(`${x.m.id}:${x.w}`));
  const lines = reveal.map((x) => WANTS[x.w].line(x.m.name));
  const text = `${PREFIX[c.voice]}${extra}${lines.length ? lines.join(' ') : q === 'budget' ? '' : "Honestly? Nobody has strong feelings about that."}`.trim();
  setClient(c.id, { status: 'talking', asked: [...c.asked, q], chat: [...(c.chat ?? []), { q, a: text }], revealed: [...c.revealed, ...newOnes.map((x) => `${x.m.id}:${x.w}`)] });
  return text;
}

export const questionText = (q: QuestionId) => QUESTIONS.find((x) => x.id === q)!.text;

export function decline(c: Client) {
  setClient(c.id, { status: 'declined' });
  play('whoosh');
  dot('happy', `You passed on the ${c.family}s. That's okay, you can't take everyone.`);
}

export function startPlanning(c: Client) {
  const st = useStore.getState();
  const tripId = st.newTrip('client', {
    name: `The ${c.family}s`, clientId: c.id, destination: c.destination ?? 'wdw', homeCity: c.homeCity, arriveAirport: 'MCO', checkIn: c.checkIn, nights: c.nights, budget: c.budget,
    guests: c.members.map((m) => ({ id: uid(), name: m.name, age: m.age })),
  });
  setClient(c.id, { status: 'planning', tripId });
  st.openClient(c.id, 'plan-setup');
  play('whoosh');
  dot('excited', `Let's plan for the ${c.family}s! Their notes are pinned at the top.`);
}

// ---------- Scoring and the trip reel ----------
export interface ReelEvent { day: number; text: string; who: string[]; delta: number; tone: 'good' | 'bad' | 'neutral'; }
export interface Evaluation { events: ReelEvent[]; happiness: Record<string, number>; avg: number; stars: number; scores: Record<string, number>; }

function parkDays(t: Trip): { date: string; park: ParkId }[] {
  if (!t.ticket) return [];
  return [...t.ticket.dates].sort().map((d) => ({ date: d, park: (t.ticket!.parks[d] ?? 'mk') as ParkId }));
}

export function wantScore(t: Trip, c: Client, w: WantId): number {
  const x = contextOf(t);
  const local = t.homeCity === 'LOCAL';
  const pd = parkDays(t);
  const has = (p: ParkId) => pd.some((d) => d.park === p) || (!!t.ticket?.hopper && pd.length >= 2);
  const meta = x.resort ? RESORT_META[x.resort.id] : null;
  const days = t.nights + 1;
  switch (w) {
    case 'castle': return pd.some((d) => d.park === 'mk') ? 1 : has('mk') ? 0.7 : 0;
    case 'starwars': return pd.some((d) => d.park === 'dhs') ? 1 : has('dhs') ? 0.7 : 0;
    case 'epcot-food': return pd.some((d) => d.park === 'epcot') ? 1 : has('epcot') ? 0.7 : 0;
    case 'animals': return pd.some((d) => d.park === 'ak') ? 1 : has('ak') ? 0.7 : 0;
    case 'pool': return !meta ? 0 : meta.pool >= 4 ? 1 : meta.pool === 3 ? 0.55 : 0.15;
    case 'luxury': return !x.resort ? 0 : ['Deluxe', 'Deluxe Villa', 'Signature Collection'].includes(x.resort.category) || x.resort.id === 'fs' ? 1 : ['Partner', 'Preferred'].includes(x.resort.category) ? 0.7 : ['Moderate', 'Prime Value'].includes(x.resort.category) ? 0.4 : 0.1;
    case 'cheap': return x.c.total <= c.budget * 0.88 ? 1 : x.c.total <= c.budget ? 0.6 : 0;
    case 'walkless': {
      if (!x.resort || !pd.length) return 0.5;
      const avg = pd.reduce((n, d) => n + travelMinutes(x.resort!, d.park), 0) / pd.length;
      return avg <= 14 ? 1 : avg <= 22 ? 0.6 : 0.15;
    }
    case 'rest': return days <= 4 ? (pd.length <= days - 1 ? 1 : 0.3) : pd.length <= days - 3 ? 1 : pd.length <= days - 2 ? 0.6 : 0.1;
    case 'max-parks': return pd.length >= days - 1 ? 1 : pd.length >= days - 2 ? 0.55 : 0.1;
    case 'nonstop': return local ? 1 : x.out && x.ret ? (x.out.stops + x.ret.stops === 0 ? 1 : x.out.stops + x.ret.stops === 1 ? 0.4 : 0.1) : 0;
    case 'no-early': return local ? 1 : x.out && x.ret ? (x.out.departMin >= 8 * 60 ? 0.5 : 0) + (x.ret.departMin >= 11 * 60 ? 0.5 : 0) : 0;
    case 'arrive-early': return local ? 1 : x.out ? (x.out.arriveMin < 12 * 60 ? 1 : x.out.arriveMin < 15 * 60 ? 0.5 : 0.1) : 0;
    case 'comfort': return local ? 1 : t.cabin === 'first' ? 1 : t.cabin === 'comfort' ? 0.9 : 0.15;
    case 'big-room': return !x.room || !meta ? 0 : x.room.mult >= 1.9 || meta.sqft >= 370 ? 1 : meta.sqft >= 314 ? 0.55 : 0.15;
    case 'together': return x.room && roomsNeeded(t.guests.length, x.room.sleeps) === 1 ? 1 : 0;
    case 'potter': {
      const parks = new Set(pd.map((d) => d.park));
      if (parks.has('usf') && parks.has('ioa') && t.ticket?.hopper) return 1;
      return parks.has('usf') || parks.has('ioa') || parks.has('epic') ? 0.7 : 0;
    }
    case 'nintendo': return pd.some((d) => d.park === 'epic') ? 1 : 0;
    case 'coasters': return pd.some((d) => d.park === 'ioa') ? 1 : pd.some((d) => d.park === 'epic') ? 0.6 : 0;
    case 'volcano': return pd.some((d) => d.park === 'vb') ? 1 : 0;
    case 'minions': return pd.some((d) => d.park === 'usf') ? 1 : 0;
    case 'express': {
      const theme = pd.filter((d) => d.park !== 'vb');
      if (!theme.length) return 0;
      const fast = theme.filter((d) => !!t.ticket?.express?.[d.date] || hotelIncludesExpress(x.resort, d.park as UorPark)).length;
      return fast / theme.length >= 0.5 ? 1 : fast > 0 ? 0.5 : 0;
    }
  }
  return 0;
}

const PARK_NAME: Record<ParkId, string> = Object.fromEntries([...PARKS, ...UOR_PARKS].map((p) => [p.id, p.name])) as Record<ParkId, string>;

export function evaluate(t: Trip, c: Client): Evaluation {
  const x = contextOf(t);
  const easy = relaxed();
  const r = rng(`${c.id}-${t.checkIn}`);
  const days = t.nights + 1;
  const pd = parkDays(t);
  const dayOf = (date: string) => Math.max(0, Math.min(days - 1, Math.round((new Date(date + 'T12:00:00').getTime() - new Date(t.checkIn + 'T12:00:00').getTime()) / 86400000)));
  const mid = Math.floor(days / 2);
  const events: ReelEvent[] = [];
  const scores: Record<string, number> = {};

  // Scene-setting moments (no score change).
  events.push({ day: 0, tone: 'neutral', who: [], delta: 0, text: t.homeCity === 'LOCAL' ? `The ${c.family}s pull up to ${x.resort?.name ?? 'the resort'}.` : `The ${c.family}s land at ${t.arriveAirport}${x.out ? ` at ${x.out.arrive}` : ''} and head to ${x.resort?.name ?? 'the resort'}.` });
  pd.forEach((d) => {
    const s = seasonOf(d.date);
    const storm = (s === 'summer' && r() < 0.45) || r() < 0.12;
    events.push({ day: dayOf(d.date), tone: 'neutral', who: [], delta: 0, text: storm ? `${PARK_NAME[d.park]}. A pop-up afternoon storm sends everyone running for cover.` : `${PARK_NAME[d.park]} day. ${r() < 0.5 ? 'Rope drop!' : 'Sunny and warm.'}` });
  });

  // Each family member's wants.
  for (const m of c.members) {
    for (const w of m.wants) {
      const sc = wantScore(t, c, w.id);
      scores[`${m.id}:${w.id}`] = sc;
      let delta = (sc - 0.5) * 36 * w.w;
      if (easy && delta < 0) delta *= 0.6;
      if (Math.abs(delta) < 3) continue;
      const def = WANTS[w.id];
      const parkFor: Partial<Record<WantId, ParkId>> = { castle: 'mk', starwars: 'dhs', 'epcot-food': 'epcot', animals: 'ak', nintendo: 'epic', coasters: 'ioa', volcano: 'vb', minions: 'usf', potter: 'ioa' };
      let day = mid;
      const pk = parkFor[w.id];
      if (pk) day = dayOf(pd.find((d) => d.park === pk)?.date ?? addDays(t.checkIn, mid));
      else if (w.id === 'express') day = pd.length ? dayOf(pd[0].date) : 1;
      else if (['nonstop', 'no-early', 'arrive-early', 'comfort'].includes(w.id)) day = w.id === 'no-early' && sc < 0.5 ? days - 1 : 0;
      else if (['pool', 'luxury', 'big-room', 'together'].includes(w.id)) day = Math.min(1, days - 1);
      else if (w.id === 'walkless') day = pd.length ? dayOf(pd[0].date) : 1;
      else if (w.id === 'cheap') day = days - 1;
      events.push({ day, tone: delta > 0 ? 'good' : 'bad', who: [m.id], delta: Math.round(delta), text: delta > 0 ? def.good(m.name) : def.bad(m.name) });
    }
  }

  // Budget: everyone feels it.
  const over = x.c.total - c.budget;
  if (over > 0) {
    const soft = c.softBudget && over <= c.budget * 0.1;
    const hit = Math.round((soft ? -8 : -24) * (easy ? 0.6 : 1));
    events.push({ day: days - 1, tone: 'bad', who: c.members.map((m) => m.id), delta: hit, text: soft ? `The trip ran $${Math.round(over).toLocaleString()} over budget. They'll live, but they noticed.` : `The final bill came in $${Math.round(over).toLocaleString()} over their budget. Ouch.` });
  } else if (x.c.total <= c.budget * 0.9) {
    events.push({ day: days - 1, tone: 'good', who: c.members.map((m) => m.id), delta: 4, text: `Came in $${Math.round(-over).toLocaleString()} under budget. That's souvenir money!` });
  }
  events.push({ day: days - 1, tone: 'neutral', who: [], delta: 0, text: t.homeCity === 'LOCAL' ? 'Time to drive home.' : `Flight home${x.ret ? ` at ${x.ret.depart}` : ''}. Goodbye, Orlando!` });
  events.sort((a, b) => a.day - b.day || (a.tone === 'neutral' ? -1 : 1));

  const happiness: Record<string, number> = {};
  for (const m of c.members) {
    const sum = events.filter((e) => e.who.includes(m.id)).reduce((n, e) => n + e.delta, 0);
    const allMet = m.wants.every((w) => (scores[`${m.id}:${w.id}`] ?? 0) >= 0.6);
    happiness[m.id] = Math.max(3, Math.min(100, Math.round(60 + sum + (allMet ? 8 : 0))));
  }
  const avg = Math.round(Object.values(happiness).reduce((a, b) => a + b, 0) / c.members.length);
  const stars = avg >= 84 ? 5 : avg >= 72 ? 4 : avg >= 60 ? 3 : avg >= 46 ? 2 : 1;
  return { events, happiness, avg, stars, scores };
}

const QUOTES: Record<number, string[]> = {
  5: ['Absolutely perfect. We are already planning the next one with you!', 'Every single detail was right. Five stars isn\'t enough.', 'You made our family\'s dream come true.'],
  4: ['A wonderful trip. Just a couple of small things.', 'We had a blast! Would book again.', 'Really great planning. Almost perfect.'],
  3: ['It was fine. Some parts were great, some... not.', 'Decent trip, but not quite what we hoped for.', 'Okay overall. Mixed feelings.'],
  2: ['Honestly, kind of disappointing.', 'We expected a lot more from a professional.', 'Too many things went wrong.'],
  1: ['Never again. This trip was a mess.', 'Worst vacation we have ever taken.', 'Do not book with this agency.'],
};

/** Send the plan to the client: score it, pay out, post the review. */
export function submitClientTrip(t: Trip) {
  const c = clientById(t.clientId);
  if (!c) return null;
  const ev = evaluate(t, c);
  const x = contextOf(t);
  const r = rng(`${c.id}-quote`);
  const vip = c.vip ? 1.5 : 1;
  const commission = Math.round((0.1 * (x.c.hotel + x.c.tickets) + (x.out ? 25 : 0) + (x.ret ? 25 : 0)) * vip);
  const tip = ev.stars === 5 ? Math.round(commission * 0.35) : ev.stars === 4 ? Math.round(commission * 0.15) : 0;
  let prestige = [-60, -25, 20, 60, 110][ev.stars - 1] * vip;
  if (relaxed() && prestige < 0) prestige *= 0.5;
  prestige = Math.round(prestige);
  const best = c.members.slice().sort((a, b) => ev.happiness[b.id] - ev.happiness[a.id]);
  const by = ev.stars >= 3 ? best[0] : best[best.length - 1];
  const highlight = ev.events.filter((e) => e.who.includes(by.id) && (ev.stars >= 3 ? e.tone === 'good' : e.tone === 'bad'))[0];
  const quote = `${QUOTES[ev.stars][Math.floor(r() * 3)]}${highlight ? ` ${highlight.text}` : ''}`;
  const result = { stars: ev.stars, happiness: ev.happiness, avg: ev.avg, commission, tip, quote, quoteBy: `${by.name} ${c.family}`, prestige, total: x.c.total };
  const a = agency();
  const review: Review = { clientId: c.id, family: c.family, stars: ev.stars, quote, by: result.quoteBy, day: a.day, vip: c.vip };
  setAgency((ag) => ({
    funds: ag.funds + commission + tip,
    prestige: Math.max(0, ag.prestige + prestige),
    reviews: [...ag.reviews, review],
    clients: ag.clients.map((k) => (k.id === c.id ? { ...k, status: 'done' as const, result } : k)),
    log: { ...ag.log, reviews: ag.log.reviews + 1, stars: ag.log.stars + ev.stars, earned: ag.log.earned + commission + tip, prestige: ag.log.prestige + prestige },
  }));
  const st = useStore.getState();
  st.patchSave((s) => ({ xp: s.xp + ev.stars * 40, points: s.points + ev.stars * 15, stats: { ...s.stats, tripsBooked: s.stats.tripsBooked + 1, spent: s.stats.spent + x.c.total } }));
  st.updateTrip({ done: true });
  checkAchievements({ ...t, done: true });
  return { ev, result };
}

export function buyUpgrade(id: string, cost: number) {
  const a = agency();
  if (a.upgrades.includes(id) || a.funds < cost) return false;
  setAgency((ag) => ({ funds: ag.funds - cost, upgrades: [...ag.upgrades, id] }));
  play('coin');
  checkAchievements();
  useFx.getState().hop();
  return true;
}

export function dismissRecap() { setAgency(() => ({ recap: null })); }
export function renameAgency(name: string) { setAgency(() => ({ name: name.trim() || 'My Travel Agency' })); }
export const clientDates = (c: Client) => `${fmtDate(c.checkIn)} – ${fmtDate(addDays(c.checkIn, c.nights), { month: 'short', day: 'numeric' })}`;
export { checkOut };
