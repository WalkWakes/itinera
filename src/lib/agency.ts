import { activeSave, useStore, uid, type Trip } from '../state/store';
import {
  WANTS, QUESTIONS, SEASONS, STORIES, TEMPER, LENS, POOLS, featuredToClient, generateClient, prestigeTier, seasonLabel, rng, tripDateFrom, wantsFor,
  type Client, type QuestionId, type WantId, type Member, type Dest, type Temper,
} from '../data/agency';
import { contextOf } from '../data/scenarios';
import { RESORT_META, travelMinutes } from '../data/resorts';
import { PARKS, type ParkId } from '../data/tickets';
import { UOR_PARKS } from '../data/universal';
import { hotelIncludesExpress, type UorPark } from '../data/universal';
import { addDays, fmtDate, seasonOf } from '../data/seasons';
import { roomsNeeded, checkOut, money } from './cost';
import { dot, useFx } from './fx';
import { play } from '../audio/sound';
import { checkAchievements } from './progress';

import { blankAgency, emptyLog, AGENCY_START, type AgencyState, type Review, type SeasonLog, type Pending } from '../data/agencyState';
export { blankAgency, AGENCY_START };
export type { AgencyState, Review, SeasonLog, Pending };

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

const installedDests = (): Dest[] => {
  const d = useStore.getState().settings.installedPacks.filter((x): x is Dest => x === 'wdw' || x === 'uor');
  return d.length ? d : ['wdw'];
};

const pickR = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

/** A past client calls back. They remember what you learned last time, but someone has a new obsession. */
export function returnClient(from: Client, day: string): Client {
  const r = rng(`${from.id}-return-${day}`);
  const dests = installedDests();
  const oldDest: Dest = from.destination ?? 'wdw';
  const destination: Dest = dests.length > 1 && r() < 0.3 ? dests.find((d) => d !== oldDest) ?? oldDest : oldDest;
  const stars = from.result?.stars ?? 3;
  const members: Member[] = from.members.map((m) => {
    let wants = m.wants.map((w) => ({ ...w }));
    if (destination !== oldDest) {
      // Park wants don't carry over to a different resort; pick new ones that fit.
      const fresh = wantsFor(r, m.age, 3, destination).filter((w) => WANTS[w.id].q === 'musts');
      wants = wants.map((w) => (WANTS[w.id].q === 'musts' ? { id: (fresh.shift() ?? w).id, w: w.w } : w));
      wants = wants.filter((w, i) => wants.findIndex((x) => x.id === w.id) === i);
    }
    return { ...m, wants };
  });
  const changed = pickR(r, members);
  const P = POOLS[destination];
  const pool = changed.age < 13 ? P.kid : changed.age < 20 ? P.teen : changed.age >= 65 ? P.senior : P.adult;
  const options = pool.filter((w) => !changed.wants.some((x) => x.id === w));
  const newWant = options.length ? pickR(r, options) : null;
  let replaced: WantId | null = null;
  if (newWant) {
    const idx = changed.wants.length > 1 ? changed.wants.length - 1 : 0;
    replaced = changed.wants[idx]?.id ?? null;
    if (changed.wants.length) changed.wants[idx] = { id: newWant, w: changed.wants[idx].w };
    else changed.wants.push({ id: newWant, w: 2 });
  }
  const has = (key: string) => { const [mid, wid] = key.split(':'); return members.some((m) => m.id === mid && m.wants.some((w) => w.id === wid)); };
  const revealed = from.revealed.filter((k) => has(k) && !(k === `${changed.id}:${newWant}`));
  const temper: Temper = stars >= 5 ? 'easygoing' : stars <= 3 ? 'picky' : from.persona.temper;
  const clash = from.clash && has(`${from.clash.a}:${from.clash.wa}`) && has(`${from.clash.b}:${from.clash.wb}`) ? from.clash : null;
  const lead = members[0];
  const destName = destination === 'uor' ? 'Universal Orlando' : 'Disney World';
  const mood = stars >= 5 ? "We're still talking about the last trip you planned!" : stars === 4 ? 'Our last trip with you was great.' : "Last trip had some bumps, but we're giving you another shot.";
  const visits = (from.returning?.visits ?? 1) + 1;
  void replaced;
  return {
    ...from,
    id: `ret-${from.id}-${day}`,
    destination, members, featured: null, status: 'inbox', asked: [], chat: [], tripId: null, result: null,
    hook: stars >= 5 ? 'Back for another one!' : stars === 4 ? 'Ready for round two.' : 'Giving you another shot.',
    intro: `Hi, it's ${lead.name} ${from.family} again! ${mood} This time we're thinking ${destName}, ${from.nights} nights.${newWant ? ` Oh, and ${changed.name} has a new obsession, so ask about that.` : ''}`,
    checkIn: tripDateFrom(day, 40 + Math.floor(r() * 100)),
    budget: Math.round((from.budget * (stars >= 5 ? 1.15 : 1.05)) / 50) * 50,
    arrived: day, deadline: addDays(day, 6), revealed,
    persona: { ...from.persona, temper }, story: null, clash,
    returning: { fromId: from.id, stars, visits }, referredBy: from.referredBy,
  };
}

/** Walk-ins, featured clients and anyone scheduled to call back today (or earlier, after a time jump). */
function arrivalsFor(a: AgencyState, day: string): { clients: Client[]; pending: Pending[] } {
  const out: Client[] = [];
  for (const s of SEASONS) for (const f of s.featured) if (f.arrived === day && !a.clients.some((c) => c.id === f.id)) out.push(featuredToClient(f));
  const rep = reputation(a);
  const pending: Pending[] = [];
  for (const p of a.pending) {
    if (p.day > day) { pending.push(p); continue; }
    const from = a.clients.find((c) => c.id === p.fromId);
    if (!from) continue;
    if (p.kind === 'return') {
      const c = returnClient(from, day);
      if (!a.clients.some((x) => x.id === c.id)) out.push(c);
    } else {
      const avoid = [...a.clients.map((c) => c.family), ...out.map((c) => c.family)];
      const r = rng(`${p.fromId}-ref`);
      out.push(generateClient(`${p.fromId}-ref-${day}`, day, a.prestige, rep ?? 3, a.upgrades, avoid, installedDests(), { temper: r() < 0.6 ? 'easygoing' : null, referredBy: from.family }));
    }
  }
  const struggling = rep !== null && rep < 2.5 && a.reviews.length >= 3;
  const r = rng(`${activeSave().id}-${day}`);
  const phone = a.upgrades.includes('phone');
  let p = 0.34 + (rep ?? 3) * 0.04 + (phone ? 0.2 : 0) - (struggling ? 0.18 : 0);
  const open = a.clients.filter((c) => c.status === 'inbox').length + out.length;
  for (let i = 0; i < (phone ? 2 : 1) && open + i < 5; i++) {
    const avoid = [...a.clients.filter((c) => ['inbox', 'talking', 'planning'].includes(c.status)).map((c) => c.family), ...out.map((c) => c.family)];
    if (r() < p) out.push(generateClient(`${activeSave().id}-${day}-${i}`, day, a.prestige, rep ?? 3, a.upgrades, avoid, installedDests()));
    p *= 0.5;
  }
  return { clients: out, pending };
}

export function startAgency(name: string) {
  setAgency((a) => { const arr = arrivalsFor(a, a.day); return { name: name.trim() || 'My Travel Agency', started: true, clients: [...a.clients, ...arr.clients], pending: arr.pending }; });
  play('success');
  checkAchievements();
}

export interface DayResult { missed: number; arrivals: Client[]; rentPaid: number; }

/** Move the calendar forward one day: expire old requests, pay rent, bring in new clients, close seasons. */
export function nextDay(quiet = false): DayResult {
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
  const { clients: arrivals, pending } = arrivalsFor(next, day);
  setAgency(() => ({ ...next, clients: [...clients, ...arrivals], pending }));
  if (quiet) return { missed, arrivals, rentPaid };
  play('whoosh');
  const back = arrivals.find((c) => c.returning);
  if (rentPaid) dot(funds < 0 ? 'worried' : 'curious', `Rent day: ${money(rentPaid)} paid for the office.${funds < 0 ? " We're in the red!" : ''}`);
  else if (missed) dot('worried', `${missed} client${missed > 1 ? 's' : ''} gave up waiting and went to another agency.`);
  else if (back) { dot('excited', `The ${back.family}s are back! They want you to plan another trip.`); play('pop'); }
  else if (arrivals.length) { dot('excited', arrivals.some((c) => c.featured) ? 'A featured client is calling!' : arrivals.some((c) => c.referredBy) ? 'Someone you impressed sent a friend your way!' : `${arrivals.length} new client${arrivals.length > 1 ? 's' : ''} in the inbox.`); play('pop'); }
  else dot('sleepy', 'A quiet day at the office.');
  return { missed, arrivals, rentPaid };
}

// ---------- Debug: time travel ----------
/** Run the calendar forward day by day, exactly as if you'd pressed Next day each time. */
export function skipDays(n: number) {
  let missed = 0, arrived = 0, rent = 0;
  for (let i = 0; i < n; i++) { const r = nextDay(true); missed += r.missed; arrived += r.arrivals.length; rent += r.rentPaid; }
  play('whoosh');
  dot('curious', `Skipped ${n} day${n === 1 ? '' : 's'}. ${arrived} client${arrived === 1 ? '' : 's'} called${missed ? `, ${missed} gave up waiting` : ''}${rent ? `, ${money(rent)} rent paid` : ''}.`);
}

/** Jump straight to a date without simulating the days in between. That day's callers still arrive. */
export function teleport(date: string) {
  const a = agency();
  const log = seasonLabel(date) !== a.log.label ? emptyLog(date) : a.log;
  const next = { ...a, day: date, lastRentMonth: date.slice(0, 7), log, recap: null };
  const { clients, pending } = arrivalsFor(next, date);
  setAgency(() => ({ ...next, clients: [...a.clients, ...clients], pending }));
  play('whoosh');
  dot('excited', `Teleported to ${fmtDate(date, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}.${clients.length ? ` ${clients.length} client${clients.length > 1 ? 's' : ''} calling.` : ''}`);
}

export function daysBetween(from: string, to: string) {
  return Math.round((new Date(to + 'T12:00:00').getTime() - new Date(from + 'T12:00:00').getTime()) / 86400000);
}

export const maxQuestions = (a: AgencyState) => 3 + (a.upgrades.includes('training') ? 1 : 0);

const PREFIX = { cheery: 'Oh! ', blunt: '', anxious: 'Hmm, okay... ', fancy: 'Well. ' };

/** Ask a question: reveals wants and returns the client's reply. */
export function ask(c: Client, q: QuestionId): string {
  const known = new Set(c.revealed);
  let reveal: { m: Member; w: WantId }[] = [];
  let extra = '';
  let custom: string | null = null;
  if (q === 'dislikes') {
    const all = c.members.flatMap((m) => m.wants.map((w) => ({ m, w: w.id, weight: w.w }))).filter((x) => !known.has(`${x.m.id}:${x.w}`)).sort((a, b) => b.weight - a.weight);
    reveal = all.slice(0, 1).map(({ m, w }) => ({ m, w }));
    if (reveal.length) extra = 'If we get this wrong, the whole trip is ruined: ';
  } else if (q === 'kids') {
    const kids = c.members.filter((m) => m.age < 18);
    if (!kids.length) custom = `${PREFIX[c.voice]}No kids on this trip! It's just us grown-ups.`;
    reveal = kids.flatMap((m) => m.wants.map((w) => ({ m, w: w.id })));
    extra = kids.map((k) => `${k.name} is ${k.age}.`).join(' ') + ' ';
  } else if (q === 'occasion') {
    custom = c.story ? `${PREFIX[c.voice]}${STORIES[c.story.id].reveal(c.members[0].name, c.family)}` : `${PREFIX[c.voice]}Not really! It's just a vacation we've wanted for a while.`;
  } else if (q === 'agree') {
    if (c.clash) {
      const A = c.members.find((m) => m.id === c.clash!.a)!;
      const B = c.members.find((m) => m.id === c.clash!.b)!;
      reveal = [{ m: A, w: c.clash.wa }, { m: B, w: c.clash.wb }];
      custom = `${PREFIX[c.voice]}Ha. Not exactly. ${WANTS[c.clash.wa].line(A.name)} Meanwhile, ${WANTS[c.clash.wb].line(B.name)} We go back and forth on it.`;
    } else {
      const left = c.members.flatMap((m) => m.wants.map((w) => ({ m, w: w.id }))).filter((x) => !known.has(`${x.m.id}:${x.w}`));
      const r = rng(`${c.id}-agree`);
      reveal = left.length ? [left[Math.floor(r() * left.length)]] : [];
      custom = `${PREFIX[c.voice]}Mostly, yes! We're pretty easy as a group.${reveal.length ? ` The only thing: ${WANTS[reveal[0].w].line(reveal[0].m.name)}` : ''}`;
    }
  } else if (q === 'great') {
    custom = `${PREFIX[c.voice]}${LENS[c.persona.lens].line} ${TEMPER[c.persona.temper].line}`;
  } else {
    reveal = c.members.flatMap((m) => m.wants.filter((w) => WANTS[w.id].q === q).map((w) => ({ m, w: w.id })));
  }
  if (q === 'budget') extra += c.softBudget ? `We could stretch a little past $${c.budget.toLocaleString()} if it's really worth it. ` : `$${c.budget.toLocaleString()} is a hard limit. Not a penny more. `;
  const newOnes = reveal.filter((x) => !known.has(`${x.m.id}:${x.w}`));
  const lines = reveal.map((x) => WANTS[x.w].line(x.m.name));
  const text = custom ?? `${PREFIX[c.voice]}${extra}${lines.length ? lines.join(' ') : q === 'budget' ? '' : "Honestly? Nobody has strong feelings about that."}`.trim();
  setClient(c.id, { status: 'talking', asked: [...c.asked, q], chat: [...(c.chat ?? []), { q, a: text }], revealed: [...c.revealed, ...newOnes.map((x) => `${x.m.id}:${x.w}`)] });
  return text;
}

/** What you know about this client beyond their wants. */
export const knows = (c: Client) => ({
  persona: c.asked.includes('great') || !!c.returning,
  story: c.asked.includes('occasion'),
  clash: c.asked.includes('agree') || (!!c.clash && c.revealed.includes(`${c.clash.a}:${c.clash.wa}`) && c.revealed.includes(`${c.clash.b}:${c.clash.wb}`)),
});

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

/** How many of the four Disney theme parks the trip reaches (Park Hopper adds one more). */
function disneyParks(t: Trip) {
  const set = new Set(parkDays(t).map((d) => d.park).filter((p) => ['mk', 'epcot', 'dhs', 'ak'].includes(p)));
  return Math.min(4, set.size + (t.ticket?.hopper && set.size >= 1 ? 1 : 0));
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
    case 'pixar': return pd.some((d) => d.park === 'dhs') ? 1 : has('dhs') ? 0.7 : 0;
    case 'thrills': { const n = disneyParks(t); return n >= 3 ? 1 : n === 2 ? 0.5 : n === 1 ? 0.15 : 0; }
    case 'splash': return t.ticket?.waterPark ? 1 : 0;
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
const CABIN: Record<string, string> = { basic: 'Basic economy', main: 'Main cabin', comfort: 'Extra legroom', first: 'First class' };

/** The plain cause behind a want's score, shown under each line of the trip report. */
export function wantReason(t: Trip, c: Client, w: WantId): string {
  const x = contextOf(t);
  const pd = parkDays(t);
  const days = t.nights + 1;
  const local = t.homeCity === 'LOCAL';
  const meta = x.resort ? RESORT_META[x.resort.id] : null;
  const rn = x.resort ? x.resort.name.replace("Disney's ", '') : null;
  const onDay = (p: ParkId) => {
    const d = pd.find((d) => d.park === p);
    if (d) return `${PARK_NAME[p]} day on ${fmtDate(d.date, { weekday: 'short', month: 'short', day: 'numeric' })}.`;
    if (t.ticket?.hopper && pd.length >= 2) return `No full ${PARK_NAME[p]} day. They only hopped over for a few hours.`;
    return `No ${PARK_NAME[p]} day on the ticket.`;
  };
  const flights = (f: string) => (local ? 'Driving in, so no flights.' : !x.out || !x.ret ? 'Flights were missing.' : f);
  switch (w) {
    case 'castle': return onDay('mk');
    case 'starwars': case 'pixar': return onDay('dhs');
    case 'epcot-food': return onDay('epcot');
    case 'animals': return onDay('ak');
    case 'nintendo': return onDay('epic');
    case 'coasters': return pd.some((d) => d.park === 'ioa') ? onDay('ioa') : pd.some((d) => d.park === 'epic') ? 'Epic Universe has coasters, but the best ones are at Islands of Adventure.' : 'No Islands of Adventure day.';
    case 'volcano': return onDay('vb');
    case 'minions': return onDay('usf');
    case 'thrills': return `${disneyParks(t)} of the 4 Disney parks on the ticket. The big rides are spread across all four.`;
    case 'splash': return t.ticket?.waterPark ? 'Water Park add-on was on the ticket.' : 'No Water Park add-on.';
    case 'pool': return meta && rn ? `${rn}'s pool is rated ${meta.pool}/5.` : 'No resort booked.';
    case 'luxury': return x.resort && rn ? `${rn} is a ${x.resort.category} resort.` : 'No resort booked.';
    case 'cheap': return `Trip cost ${money(x.c.total)} on a ${money(c.budget)} budget (${Math.round((x.c.total / Math.max(1, c.budget)) * 100)}%). Under 88% is what they call a deal.`;
    case 'walkless': {
      if (!x.resort || !pd.length) return 'No resort or park days to judge.';
      const avg = Math.round(pd.reduce((n, d) => n + travelMinutes(x.resort!, d.park), 0) / pd.length);
      return `About ${avg} minutes door to gate from ${rn}, on average. Under 15 feels easy.`;
    }
    case 'rest': case 'max-parks': return `${pd.length} park day${pd.length === 1 ? '' : 's'} in a ${days}-day trip.`;
    case 'nonstop': return flights(`${(x.out?.stops ?? 0) + (x.ret?.stops ?? 0)} stop${(x.out?.stops ?? 0) + (x.ret?.stops ?? 0) === 1 ? '' : 's'} across both flights.`);
    case 'no-early': return flights(`Out at ${x.out?.depart}, home at ${x.ret?.depart}. Before 8 am out or 11 am home is too early.`);
    case 'arrive-early': return local ? 'Driving in, so they arrived when they liked.' : x.out ? `Landed at ${x.out.arrive}.` : 'No outbound flight.';
    case 'comfort': return flights(`${CABIN[t.cabin] ?? t.cabin} seats.`);
    case 'big-room': return x.room && meta ? `${x.room.name}, about ${meta.sqft} sq ft.` : 'No room booked.';
    case 'together': return x.room ? `${roomsNeeded(t.guests.length, x.room.sleeps)} room${roomsNeeded(t.guests.length, x.room.sleeps) === 1 ? '' : 's'} for ${t.guests.length} people.` : 'No room booked.';
    case 'potter': {
      const parks = new Set(pd.map((d) => d.park));
      if (parks.has('usf') && parks.has('ioa') && t.ticket?.hopper) return 'Both Universal parks with park-to-park, so they rode the Hogwarts Express.';
      if (parks.has('usf') || parks.has('ioa') || parks.has('epic')) return 'Only one Wizarding World. The Hogwarts Express needs both parks plus park-to-park.';
      return 'No Universal Studios or Islands of Adventure day.';
    }
    case 'express': {
      const theme = pd.filter((d) => d.park !== 'vb');
      const fast = theme.filter((d) => !!t.ticket?.express?.[d.date] || hotelIncludesExpress(x.resort, d.park as UorPark)).length;
      return `Express on ${fast} of ${theme.length} theme park day${theme.length === 1 ? '' : 's'}.`;
    }
  }
  return '';
}

export type EventKind = 'scene' | 'want' | 'moment' | 'clash' | 'budget';
export interface ReelEvent { day: number; text: string; who: string[]; delta: number; tone: 'good' | 'bad' | 'neutral'; why?: string; hidden?: boolean; kind?: EventKind; want?: WantId; }
export interface Evaluation { events: ReelEvent[]; happiness: Record<string, number>; avg: number; stars: number; scores: Record<string, number>; thresholds: number[]; }

function parkDays(t: Trip): { date: string; park: ParkId }[] {
  if (!t.ticket) return [];
  return [...t.ticket.dates].sort().map((d) => ({ date: d, park: (t.ticket!.parks[d] ?? 'mk') as ParkId }));
}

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
  const temper = TEMPER[c.persona?.temper ?? 'normal'];
  const lens = LENS[c.persona?.lens ?? 'magic'];
  const known = knows(c);
  // Personality shapes how much each moment moves them.
  const feel = (d: number) => (d < 0 ? d * temper.bad * (easy ? 0.6 : 1) : d * temper.good);

  events.push({ day: 0, tone: 'neutral', who: [], delta: 0, kind: 'scene', text: t.homeCity === 'LOCAL' ? `The ${c.family}s pull up to ${x.resort?.name ?? 'the resort'}.` : `The ${c.family}s land at ${t.arriveAirport}${x.out ? ` at ${x.out.arrive}` : ''} and head to ${x.resort?.name ?? 'the resort'}.` });
  pd.forEach((d) => {
    const s = seasonOf(d.date);
    const storm = (s === 'summer' && r() < 0.45) || r() < 0.12;
    events.push({ day: dayOf(d.date), tone: 'neutral', who: [], delta: 0, kind: 'scene', text: storm ? `${PARK_NAME[d.park]}. A pop-up afternoon storm sends everyone running for cover.` : `${PARK_NAME[d.park]} day. ${r() < 0.5 ? 'Rope drop!' : 'Sunny and warm.'}` });
  });

  const parkFor: Partial<Record<WantId, ParkId>> = { castle: 'mk', starwars: 'dhs', pixar: 'dhs', 'epcot-food': 'epcot', animals: 'ak', nintendo: 'epic', coasters: 'ioa', volcano: 'vb', minions: 'usf', potter: 'ioa' };
  const dayFor = (w: WantId, sc: number) => {
    const pk = parkFor[w];
    if (pk) return dayOf(pd.find((d) => d.park === pk)?.date ?? addDays(t.checkIn, mid));
    if (w === 'express' || w === 'walkless' || w === 'thrills') return pd.length ? dayOf(pd[0].date) : 1;
    if (['nonstop', 'no-early', 'arrive-early', 'comfort'].includes(w)) return w === 'no-early' && sc < 0.5 ? days - 1 : 0;
    if (['pool', 'luxury', 'big-room', 'together', 'splash'].includes(w)) return Math.min(1, days - 1);
    if (w === 'cheap') return days - 1;
    return mid;
  };

  // Each person's wants, weighted by what this family cares about most.
  for (const m of c.members) {
    for (const w of m.wants) {
      const sc = wantScore(t, c, w.id);
      scores[`${m.id}:${w.id}`] = sc;
      const delta = feel((sc - 0.5) * 36 * w.w * lens.weight(w.id));
      if (Math.abs(delta) < 3) continue;
      const def = WANTS[w.id];
      events.push({ day: dayFor(w.id, sc), tone: delta > 0 ? 'good' : 'bad', who: [m.id], delta: Math.round(delta), kind: 'want', want: w.id, text: delta > 0 ? def.good(m.name) : def.bad(m.name), why: wantReason(t, c, w.id), hidden: !c.revealed.includes(`${m.id}:${w.id}`) });
    }
  }

  // The occasion: one moment the whole family will remember.
  if (c.story) {
    const def = STORIES[c.story.id];
    const parts = c.story.moment.map((w) => ({ w, sc: wantScore(t, c, w) }));
    const ms = Math.min(...parts.map((p) => p.sc));
    const base = ms >= 0.6 ? 12 : ms >= 0.4 ? -4 : -14;
    const delta = Math.round(feel(base * (c.persona?.lens === 'magic' ? 1.25 : 1)));
    const day = Math.max(...c.story.moment.map((w) => dayFor(w, ms)));
    events.push({ day, tone: delta > 0 ? 'good' : 'bad', who: c.members.map((m) => m.id), delta, kind: 'moment', text: `${def.label}: ${ms >= 0.6 ? def.good(c.family) : def.bad(c.family)}`, why: `The moment needed ${parts.map((p) => `${WANTS[p.w].label} (${p.sc >= 0.6 ? 'yes' : p.sc >= 0.4 ? 'sort of' : 'no'})`).join(' and ')}.`, hidden: !known.story });
  }

  // The family clash: who did you side with?
  if (c.clash) {
    const A = c.members.find((m) => m.id === c.clash!.a);
    const B = c.members.find((m) => m.id === c.clash!.b);
    if (A && B) {
      const sa = scores[`${A.id}:${c.clash.wa}`] ?? wantScore(t, c, c.clash.wa);
      const sb = scores[`${B.id}:${c.clash.wb}`] ?? wantScore(t, c, c.clash.wb);
      const why = `${A.name}: ${WANTS[c.clash.wa].label} (${Math.round(sa * 100)}%). ${B.name}: ${WANTS[c.clash.wb].label} (${Math.round(sb * 100)}%).`;
      const hidden = !known.clash;
      if (sa >= 0.5 && sb >= 0.5) events.push({ day: days - 1, tone: 'good', who: [A.id, B.id], delta: Math.round(feel(6)), kind: 'clash', text: `${A.name} and ${B.name} wanted opposite things, and you found a middle ground both could live with.`, why, hidden });
      else if (sa < 0.5 && sb < 0.5) events.push({ day: days - 1, tone: 'bad', who: [A.id, B.id], delta: Math.round(feel(-4)), kind: 'clash', text: `Neither ${A.name} nor ${B.name} got their way. They bickered about it on the ride home.`, why, hidden });
      else {
        const [win, lose] = sa > sb ? [A, B] : [B, A];
        events.push({ day: days - 1, tone: 'bad', who: [lose.id], delta: Math.round(feel(-6)), kind: 'clash', text: `${lose.name} felt overruled. You sided with ${win.name}.`, why, hidden });
      }
    }
  }

  // Budget: everyone feels it.
  const over = x.c.total - c.budget;
  const valueLens = c.persona?.lens === 'value' ? 1.3 : 1;
  const budgetWhy = `${money(x.c.total)} total on a ${money(c.budget)} budget${c.softBudget ? ' (a little flexible)' : ' (hard limit)'}.`;
  if (over > 0) {
    const soft = c.softBudget && over <= c.budget * 0.1;
    const hit = Math.round(feel((soft ? -8 : -24) * valueLens));
    events.push({ day: days - 1, tone: 'bad', who: c.members.map((m) => m.id), delta: hit, kind: 'budget', why: budgetWhy, hidden: !c.asked.includes('budget'), text: soft ? `The trip ran $${Math.round(over).toLocaleString()} over budget. They'll live, but they noticed.` : `The final bill came in $${Math.round(over).toLocaleString()} over their budget. Ouch.` });
  } else if (x.c.total <= c.budget * 0.9) {
    events.push({ day: days - 1, tone: 'good', who: c.members.map((m) => m.id), delta: Math.round(feel(4 * valueLens)), kind: 'budget', why: budgetWhy, text: `Came in $${Math.round(-over).toLocaleString()} under budget. That's souvenir money!` });
  }
  events.push({ day: days - 1, tone: 'neutral', who: [], delta: 0, kind: 'scene', text: t.homeCity === 'LOCAL' ? 'Time to drive home.' : `Flight home${x.ret ? ` at ${x.ret.depart}` : ''}. Goodbye, Orlando!` });
  events.sort((a, b) => a.day - b.day || (a.tone === 'neutral' ? -1 : 1));

  const happiness: Record<string, number> = {};
  for (const m of c.members) {
    const sum = events.filter((e) => e.who.includes(m.id)).reduce((n, e) => n + e.delta, 0);
    const allMet = m.wants.every((w) => (scores[`${m.id}:${w.id}`] ?? 0) >= 0.6);
    happiness[m.id] = Math.max(3, Math.min(100, Math.round(60 + sum + (allMet ? 8 : 0))));
  }
  const avg = Math.round(Object.values(happiness).reduce((a, b) => a + b, 0) / c.members.length);
  const thresholds = [84, 72, 60, 46].map((n) => n + temper.shift);
  const stars = avg >= thresholds[0] ? 5 : avg >= thresholds[1] ? 4 : avg >= thresholds[2] ? 3 : avg >= thresholds[3] ? 2 : 1;
  return { events, happiness, avg, stars, scores, thresholds };
}

/** The handful of things that decided the review, for the breakdown under the stars. */
export function reviewDrivers(ev: Evaluation) {
  const scored = ev.events.filter((e) => e.delta !== 0);
  const weight = (e: ReelEvent) => Math.abs(e.delta) * Math.max(1, e.who.length);
  return {
    best: scored.filter((e) => e.delta > 0).sort((a, b) => weight(b) - weight(a)).slice(0, 3),
    worst: scored.filter((e) => e.delta < 0).sort((a, b) => weight(b) - weight(a)).slice(0, 3),
    blind: scored.filter((e) => e.hidden && e.delta < 0),
  };
}

const QUOTES: Record<number, string[]> = {
  5: ['Absolutely perfect. We are already planning the next one with you!', 'Every single detail was right. Five stars isn\'t enough.', 'You made our family\'s dream come true.'],
  4: ['A wonderful trip. Just a couple of small things.', 'We had a blast! Would book again.', 'Really great planning. Almost perfect.'],
  3: ['It was fine. Some parts were great, some... not.', 'Decent trip, but not quite what we hoped for.', 'Okay overall. Mixed feelings.'],
  2: ['Honestly, kind of disappointing.', 'We expected a lot more from a professional.', 'Too many things went wrong.'],
  1: ['Never again. This trip was a mess.', 'Worst vacation we have ever taken.', 'Do not book with this agency.'],
};
const PICKY_QUOTES: Record<number, string> = { 5: 'I am hard to impress. I am impressed.', 4: 'Very good. Not flawless, and I did notice.', 3: 'Adequate. I expected more attention to detail.' };

/** Send the plan to the client: score it, pay out, post the review. */
export function submitClientTrip(t: Trip) {
  const c = clientById(t.clientId);
  if (!c) return null;
  const ev = evaluate(t, c);
  const x = contextOf(t);
  const r = rng(`${c.id}-quote`);
  const vip = c.vip ? 1.5 : 1;
  const loyal = c.returning ? 1.1 : 1;
  const commission = Math.round((0.1 * (x.c.hotel + x.c.tickets) + (x.out ? 25 : 0) + (x.ret ? 25 : 0)) * vip * loyal);
  const tip = ev.stars === 5 ? Math.round(commission * 0.35) : ev.stars === 4 ? Math.round(commission * 0.15) : 0;
  let prestige = [-60, -25, 20, 60, 110][ev.stars - 1] * vip;
  if (relaxed() && prestige < 0) prestige *= 0.5;
  prestige = Math.round(prestige);
  const best = c.members.slice().sort((a, b) => ev.happiness[b.id] - ev.happiness[a.id]);
  const by = ev.stars >= 3 ? best[0] : best[best.length - 1];
  const highlight = ev.events.filter((e) => e.who.includes(by.id) && (ev.stars >= 3 ? e.tone === 'good' : e.tone === 'bad'))[0];
  const base = c.persona?.temper === 'picky' && PICKY_QUOTES[ev.stars] && r() < 0.6 ? PICKY_QUOTES[ev.stars] : QUOTES[ev.stars][Math.floor(r() * 3)];
  const quote = `${base}${highlight ? ` ${highlight.text}` : ''}`;
  const a = agency();
  // Happy clients come back, and the happiest tell their friends.
  const pr = rng(`${c.id}-after`);
  const later: Pending[] = [];
  const backChance = ({ 5: 0.8, 4: 0.6, 3: 0.3 } as Record<number, number>)[ev.stars] ?? 0;
  if (pr() < backChance) later.push({ kind: 'return', fromId: c.id, day: addDays(a.day, 40 + Math.floor(pr() * 50)) });
  if (ev.stars === 5 && pr() < 0.75) later.push({ kind: 'referral', fromId: c.id, day: addDays(a.day, 8 + Math.floor(pr() * 18)) });
  const result = { stars: ev.stars, happiness: ev.happiness, avg: ev.avg, commission, tip, quote, quoteBy: `${by.name} ${c.family}`, prestige, total: x.c.total, comingBack: later.some((p) => p.kind === 'return'), referral: later.some((p) => p.kind === 'referral') };
  const review: Review = { clientId: c.id, family: c.family, stars: ev.stars, quote, by: result.quoteBy, day: a.day, vip: c.vip };
  setAgency((ag) => ({
    funds: ag.funds + commission + tip,
    prestige: Math.max(0, ag.prestige + prestige),
    reviews: [...ag.reviews, review],
    clients: ag.clients.map((k) => (k.id === c.id ? { ...k, status: 'done' as const, result } : k)),
    pending: [...ag.pending, ...later],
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
