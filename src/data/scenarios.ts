import type { Trip, Guest } from '../state/store';
import { costOf, tripFlights, roomsNeeded, type Breakdown } from '../lib/cost';
import { resortById, type Resort, type Room } from './resorts';
import type { Flight } from './travel';

export interface Ctx { t: Trip; c: Breakdown; resort: Resort | null; room: Room | null; out: Flight | null; ret: Flight | null; }
export interface Objective { id: string; label: string; check: (x: Ctx) => boolean; }
export interface Scenario {
  id: string;
  title: string;
  client: string;
  blurb: string;
  hue: string;
  difficulty: 1 | 2 | 3;
  requires: string | null;
  preset: { homeCity: string; arriveAirport?: 'MCO' | 'SFB'; checkIn: string; nights: number; budget: number; guests: Omit<Guest, 'id'>[] };
  objectives: Objective[];
  rewards: { xp: number; points: number; unlocks: string[] };
}

const ONSITE = ['Value', 'Moderate', 'Deluxe', 'Deluxe Villa', 'Campground'];
const underBudget: Objective = { id: 'budget', label: 'Stay under budget', check: ({ t, c }) => t.budget !== null && c.total <= t.budget };
const flightsBoth: Objective = { id: 'flights', label: 'Book flights there and back', check: ({ out, ret }) => !!out && !!ret };
const parkDays = (n: number): Objective => ({ id: `days${n}`, label: `At least ${n} park days`, check: ({ t }) => (t.ticket?.dates.length ?? 0) >= n });
const onsite: Objective = { id: 'onsite', label: 'Stay at a Disney-owned resort', check: ({ resort }) => !!resort && ONSITE.includes(resort.category) };

export const SCENARIOS: Scenario[] = [
  {
    id: 'first-family', title: 'First Family Trip', client: 'The Hendersons', hue: '#5BA35A', difficulty: 1, requires: null,
    blurb: "Mark and Dana have never been to Disney World. Their kids, 8 and 5, are counting down the days. They want it simple and on budget.",
    preset: { homeCity: 'ATL', checkIn: '2027-02-01', nights: 4, budget: 5500, guests: [{ name: 'Mark', age: 41 }, { name: 'Dana', age: 39 }, { name: 'Ava', age: 8 }, { name: 'Leo', age: 5 }] },
    objectives: [flightsBoth, onsite, parkDays(3), underBudget],
    rewards: { xp: 300, points: 150, unlocks: ['park:epcot'] },
  },
  {
    id: 'honeymoon', title: 'Honeymoon Magic', client: 'Priya and Sam', hue: '#E889B5', difficulty: 2, requires: 'first-family',
    blurb: 'Newlyweds from Boston want a splurge: a Deluxe resort, hopping between parks and no layovers.',
    preset: { homeCity: 'BOS', checkIn: '2027-10-11', nights: 6, budget: 9500, guests: [{ name: 'Priya', age: 29 }, { name: 'Sam', age: 31 }] },
    objectives: [
      { id: 'deluxe', label: 'Book a Deluxe or Deluxe Villa resort', check: ({ resort }) => !!resort && (resort.category === 'Deluxe' || resort.category === 'Deluxe Villa') },
      { id: 'hopper', label: 'Add Park Hopper', check: ({ t }) => !!t.ticket?.hopper },
      { id: 'nonstop', label: 'Nonstop flights both ways', check: ({ out, ret }) => !!out && !!ret && out.stops === 0 && ret.stops === 0 },
      underBudget,
    ],
    rewards: { xp: 400, points: 220, unlocks: ['park:dhs'] },
  },
  {
    id: 'local-weekend', title: 'Local Weekend', client: 'The Riveras', hue: '#4FB3BF', difficulty: 1, requires: 'first-family',
    blurb: 'Orlando locals want a quick staycation: two park days and a resort on the Skyliner.',
    preset: { homeCity: 'LOCAL', checkIn: '2027-09-10', nights: 2, budget: 1800, guests: [{ name: 'Marco', age: 33 }, { name: 'Elena', age: 32 }] },
    objectives: [
      { id: 'skyliner', label: 'Stay at a Skyliner resort', check: ({ resort }) => !!resort && resort.transport.includes('Skyliner') },
      parkDays(2), underBudget,
    ],
    rewards: { xp: 250, points: 140, unlocks: ['feature:hopper'] },
  },
  {
    id: 'grandma', title: "Grandma's 80th", client: 'The Okafors', hue: '#F6C945', difficulty: 2, requires: 'honeymoon',
    blurb: 'Seven family members from Chicago are celebrating Grandma Ada. They want to stay together in one big room.',
    preset: { homeCity: 'ORD', checkIn: '2027-06-21', nights: 5, budget: 15000, guests: [{ name: 'Ada', age: 80 }, { name: 'Chidi', age: 52 }, { name: 'Ngozi', age: 50 }, { name: 'Tolu', age: 24 }, { name: 'Kemi', age: 19 }, { name: 'Obi', age: 9 }, { name: 'Zara', age: 6 }] },
    objectives: [
      { id: 'oneroom', label: 'Everyone fits in one room', check: ({ t, room }) => !!room && roomsNeeded(t.guests.length, room.sleeps) === 1 },
      flightsBoth, parkDays(4), underBudget,
    ],
    rewards: { xp: 450, points: 260, unlocks: ['park:ak'] },
  },
  {
    id: 'spring-break', title: 'Spring Break Scramble', client: 'The Bakers', hue: '#EE7D6B', difficulty: 2, requires: 'local-weekend',
    blurb: "Family of five from Philadelphia, peak spring break. They booked late, so value matters.",
    preset: { homeCity: 'PHL', checkIn: '2027-03-22', nights: 5, budget: 9000, guests: [{ name: 'Tom', age: 44 }, { name: 'Jess', age: 42 }, { name: 'Max', age: 14 }, { name: 'Lily', age: 11 }, { name: 'Ben', age: 7 }] },
    objectives: [
      { id: 'sleeps5', label: 'One room that sleeps 5', check: ({ t, room }) => !!room && roomsNeeded(t.guests.length, room.sleeps) === 1 },
      flightsBoth, parkDays(4), underBudget,
    ],
    rewards: { xp: 450, points: 260, unlocks: ['feature:waterpark'] },
  },
  {
    id: 'backpackers', title: 'Budget Backpackers', client: 'Three college friends', hue: '#7C8A3E', difficulty: 3, requires: 'spring-break',
    blurb: 'Jordan, Kai and Remy from Charlotte have $2,300 total. Every dollar counts.',
    preset: { homeCity: 'CLT', checkIn: '2027-08-23', nights: 4, budget: 2300, guests: [{ name: 'Jordan', age: 20 }, { name: 'Kai', age: 21 }, { name: 'Remy', age: 20 }] },
    objectives: [
      { id: 'value', label: 'Stay at a Value resort or cheaper', check: ({ resort }) => !!resort && ['Value', 'Disney Springs Area', 'Campground'].includes(resort.category) },
      flightsBoth, parkDays(3), underBudget,
    ],
    rewards: { xp: 500, points: 320, unlocks: ['tickets:3', 'tickets:4'] },
  },
  {
    id: 'thanksgiving', title: 'Thanksgiving Crowd', client: 'The Nguyens', hue: '#C8642B', difficulty: 3, requires: 'grandma',
    blurb: 'Six from Dallas over Thanksgiving week. They want to land before noon so day one isn\'t wasted.',
    preset: { homeCity: 'DFW', checkIn: '2027-11-22', nights: 4, budget: 12000, guests: [{ name: 'Minh', age: 46 }, { name: 'Lan', age: 45 }, { name: 'Bao', age: 17 }, { name: 'Mai', age: 15 }, { name: 'An', age: 10 }, { name: 'Hoa', age: 72 }] },
    objectives: [
      { id: 'early', label: 'Land in Orlando before noon', check: ({ out }) => !!out && out.arriveMin < 12 * 60 },
      onsite, parkDays(3), underBudget,
    ],
    rewards: { xp: 550, points: 340, unlocks: ['cabin:comfort'] },
  },
  {
    id: 'luxury-holiday', title: 'Luxury Holiday', client: 'The Whitfields', hue: '#B9A6E0', difficulty: 3, requires: 'thanksgiving',
    blurb: 'A family of four from Los Angeles wants the full VIP treatment for Christmas week. Money is no object... almost.',
    preset: { homeCity: 'LAX', checkIn: '2027-12-20', nights: 5, budget: 24000, guests: [{ name: 'James', age: 48 }, { name: 'Claire', age: 46 }, { name: 'Olivia', age: 13 }, { name: 'Henry', age: 10 }] },
    objectives: [
      { id: 'eeh', label: 'A resort with Extended Evening Hours', check: ({ resort }) => !!resort && resort.perks.includes('Extended Evening Hours') },
      { id: 'first', label: 'Fly first class', check: ({ t, out, ret }) => !!out && !!ret && t.cabin === 'first' },
      { id: 'hopper', label: 'Add Park Hopper', check: ({ t }) => !!t.ticket?.hopper },
      underBudget,
    ],
    rewards: { xp: 700, points: 450, unlocks: ['resort:gf'] },
  },
];

export const scenarioById = (id: string | null) => SCENARIOS.find((s) => s.id === id) ?? null;

export function contextOf(t: Trip): Ctx {
  const resort = resortById(t.resortId);
  const room = resort?.rooms.find((r) => r.id === t.roomId) ?? null;
  const { out, ret } = tripFlights(t);
  return { t, c: costOf(t), resort, room, out, ret };
}

/** 1 star for booking, then more for objectives met (3 stars needs all of them). */
export function grade(s: Scenario, t: Trip) {
  const x = contextOf(t);
  const met = s.objectives.filter((o) => o.check(x)).map((o) => o.id);
  const ratio = met.length / s.objectives.length;
  const stars = ratio === 1 ? 3 : ratio >= 0.5 ? 2 : 1;
  return { met, stars };
}
