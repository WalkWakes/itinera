import { seasonOf, type Season } from './seasons';

export interface Origin { code: string; city: string; miles: number; sfb?: boolean; }

// Home airports. Distances are approximate great-circle miles to MCO.
export const ORIGINS: Origin[] = [
  { code: 'LOCAL', city: "I'm local (drive in)", miles: 0 },
  { code: 'ATL', city: 'Atlanta', miles: 404 },
  { code: 'BOS', city: 'Boston', miles: 1121 },
  { code: 'BNA', city: 'Nashville', miles: 616 },
  { code: 'BWI', city: 'Baltimore', miles: 787 },
  { code: 'CLT', city: 'Charlotte', miles: 468 },
  { code: 'CMH', city: 'Columbus', miles: 802, sfb: true },
  { code: 'CVG', city: 'Cincinnati', miles: 757, sfb: true },
  { code: 'DCA', city: 'Washington, D.C.', miles: 759 },
  { code: 'DEN', city: 'Denver', miles: 1546 },
  { code: 'DFW', city: 'Dallas-Fort Worth', miles: 985 },
  { code: 'DTW', city: 'Detroit', miles: 957 },
  { code: 'EWR', city: 'Newark', miles: 937 },
  { code: 'IAH', city: 'Houston', miles: 854 },
  { code: 'IND', city: 'Indianapolis', miles: 828, sfb: true },
  { code: 'JFK', city: 'New York (JFK)', miles: 944 },
  { code: 'LAS', city: 'Las Vegas', miles: 2039 },
  { code: 'LAX', city: 'Los Angeles', miles: 2218 },
  { code: 'MSP', city: 'Minneapolis', miles: 1310 },
  { code: 'ORD', city: 'Chicago', miles: 1005 },
  { code: 'PHL', city: 'Philadelphia', miles: 861 },
  { code: 'PHX', city: 'Phoenix', miles: 1848 },
  { code: 'PIT', city: 'Pittsburgh', miles: 834, sfb: true },
  { code: 'RDU', city: 'Raleigh-Durham', miles: 534 },
  { code: 'SEA', city: 'Seattle', miles: 2554 },
  { code: 'SFO', city: 'San Francisco', miles: 2448 },
  { code: 'STL', city: 'St. Louis', miles: 880 },
];

export const originBy = (c: string) => ORIGINS.find((o) => o.code === c) ?? ORIGINS[1];

export type CabinId = 'basic' | 'main' | 'comfort' | 'first';

interface Airline {
  id: string; name: string; factor: number; color: string;
  bag: number;      // first checked bag, each way
  carryOn: number;  // carry-on fee per person each way (0 = free)
  cabins: Partial<Record<CabinId, { name: string; mult: number }>>;
  sfbOnly?: boolean; mcoOnly?: boolean;
}

// Cabin multipliers are relative to the main-cabin fare. Domestic first class on leisure routes to Orlando
// typically runs about 3-4x main; extra-legroom seats add roughly 35-50%. Modeled, not live fares.
const MAJOR = { basic: { name: 'Basic Economy', mult: 0.8 }, main: { name: 'Main Cabin', mult: 1 }, comfort: { name: 'Extra Legroom', mult: 1.42 }, first: { name: 'First Class', mult: 3.4 } };
export const AIRLINES: Airline[] = [
  { id: 'dl', name: 'Delta', factor: 1.12, color: '#C9563F', bag: 40, carryOn: 0, mcoOnly: true, cabins: { ...MAJOR, comfort: { name: 'Comfort+', mult: 1.45 } } },
  { id: 'aa', name: 'American', factor: 1.05, color: '#5E9AA8', bag: 40, carryOn: 0, mcoOnly: true, cabins: { ...MAJOR, comfort: { name: 'Main Cabin Extra', mult: 1.4 } } },
  { id: 'ua', name: 'United', factor: 1.06, color: '#2B3350', bag: 40, carryOn: 0, mcoOnly: true, cabins: { ...MAJOR, comfort: { name: 'Economy Plus', mult: 1.4 } } },
  { id: 'wn', name: 'Southwest', factor: 0.95, color: '#E3A73B', bag: 35, carryOn: 0, mcoOnly: true, cabins: { basic: { name: 'Basic', mult: 0.85 }, main: { name: 'Choice', mult: 1 }, comfort: { name: 'Extra Legroom', mult: 1.5 } } },
  { id: 'b6', name: 'JetBlue', factor: 0.98, color: '#4F7F94', bag: 40, carryOn: 0, mcoOnly: true, cabins: { basic: { name: 'Blue Basic', mult: 0.82 }, main: { name: 'Blue', mult: 1 }, comfort: { name: 'Even More Space', mult: 1.38 } } },
  { id: 'nk', name: 'Spirit', factor: 0.6, color: '#C99E22', bag: 50, carryOn: 55, mcoOnly: true, cabins: { main: { name: 'Value', mult: 1 }, comfort: { name: 'Big Front Seat', mult: 1.95 } } },
  { id: 'f9', name: 'Frontier', factor: 0.62, color: '#7C8A3E', bag: 50, carryOn: 55, mcoOnly: true, cabins: { main: { name: 'Basic', mult: 1 }, comfort: { name: 'UpFront Plus', mult: 1.7 } } },
  { id: 'g4', name: 'Allegiant', factor: 0.66, color: '#E8866F', bag: 45, carryOn: 40, sfbOnly: true, cabins: { main: { name: 'Standard', mult: 1 }, comfort: { name: 'Allegiant Extra', mult: 1.35 } } },
];

export const CABINS: { id: CabinId; name: string }[] = [
  { id: 'basic', name: 'Basic' },
  { id: 'main', name: 'Main' },
  { id: 'comfort', name: 'Extra legroom' },
  { id: 'first', name: 'First' },
];

const SEASON_FARE: Record<Season, number> = { value: 0.85, regular: 1, summer: 1.18, peak: 1.42, holiday: 1.75 };

export interface Flight {
  id: string; dir: 'out' | 'ret'; airline: Airline; from: string; to: string; date: string;
  depart: string; arrive: string; departMin: number; arriveMin: number;
  stops: number; minutes: number; fare: number; // per person one way, main cabin, before bags
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

export const fmtTime = (m: number) => {
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

/** Modeled one-way fares, deterministic per route and date so the same search always shows the same flights. */
export function searchFlights(home: string, airport: 'MCO' | 'SFB', date: string, dir: 'out' | 'ret'): Flight[] {
  const o = originBy(home);
  if (o.code === 'LOCAL') return [];
  if (airport === 'SFB' && !o.sfb) return [];
  const rnd = hash(`${home}-${airport}-${date}-${dir}`);
  const lines = AIRLINES.filter((a) => (airport === 'SFB' ? a.sfbOnly : a.mcoOnly));
  const out: Flight[] = [];
  const tz = dir === 'out' ? 0 : 0;
  lines.forEach((a) => {
    const count = airport === 'SFB' ? 2 : rnd() < 0.2 ? 0 : 1 + Math.floor(rnd() * 2);
    for (let i = 0; i < count; i++) {
      const stops = o.miles > 1400 && rnd() < 0.45 ? 1 : rnd() < 0.15 ? 1 : 0;
      const minutes = Math.round((o.miles / 470) * 60 + 35 + stops * (70 + rnd() * 60));
      const dep = 330 + Math.floor(rnd() * 32) * 30 + tz;
      const raw = (55 + o.miles * 0.14) * SEASON_FARE[seasonOf(date)] * a.factor * (stops ? 0.88 : 1) * (0.85 + rnd() * 0.35);
      out.push({
        id: `${dir}-${a.id}-${i}-${home}-${airport}-${date}`, dir, airline: a,
        from: dir === 'out' ? home : airport, to: dir === 'out' ? airport : home, date,
        depart: fmtTime(dep), arrive: fmtTime(dep + minutes), departMin: dep, arriveMin: dep + minutes,
        stops, minutes, fare: Math.round(raw),
      });
    }
  });
  return out.sort((x, y) => x.fare - y.fare);
}

export function flightById(id: string | null, home: string, airport: 'MCO' | 'SFB', date: string, dir: 'out' | 'ret') {
  if (!id) return null;
  return searchFlights(home, airport, date, dir).find((f) => f.id === id) ?? null;
}

export function cabinFor(f: Flight, cabin: CabinId) {
  return f.airline.cabins[cabin] ?? null;
}

/** One leg for the whole party. Lap infants under 2 fly free. First class includes 2 checked bags each. */
export function flightTotal(f: Flight, cabin: CabinId, ages: number[], bags: number) {
  const c = cabinFor(f, cabin) ?? f.airline.cabins.main!;
  const seats = ages.filter((a) => a >= 2).length;
  const fare = Math.round(f.fare * c.mult) * seats;
  const freeBags = cabin === 'first' ? seats * 2 : 0;
  const bagFees = Math.max(0, bags - freeBags) * f.airline.bag + f.airline.carryOn * seats;
  return { seats, fare, bagFees, total: fare + bagFees, cabinName: c.name };
}

export interface TransportOption { id: string; name: string; blurb: string; source: 'official' | 'est'; quote: (o: { nights: number; people: number; from: 'MCO' | 'SFB' | 'LOCAL'; parkingPerNight: number }) => number; }

// Disney parking: overnight resort parking by category is official ($15/$20/$25). Theme park parking is
// included free for Disney Resort hotel guests. Shuttle, rideshare and rental prices are modeled estimates.
export const TRANSPORT: TransportOption[] = [
  { id: 'own', name: 'Drive my own car', blurb: 'Pay resort parking each night.', source: 'official', quote: ({ nights, parkingPerNight }) => nights * parkingPerNight },
  { id: 'rental', name: 'Rental car', blurb: 'Freedom to explore, plus parking.', source: 'est', quote: ({ nights, parkingPerNight }) => (nights + 1) * 68 + nights * parkingPerNight + 60 },
  { id: 'shuttle', name: 'Airport shuttle', blurb: 'Shared ride to your resort.', source: 'est', quote: ({ people, from }) => (from === 'SFB' ? 0 : people * 17 * 2) },
  { id: 'rideshare', name: 'Rideshare', blurb: 'Uber or Lyft, door to door.', source: 'est', quote: ({ people, from }) => (from === 'SFB' ? 85 : 55) * 2 * (people > 4 ? 1.6 : 1) },
  { id: 'town', name: 'Private town car', blurb: 'Driver waits at baggage claim.', source: 'est', quote: ({ people, from }) => (from === 'SFB' ? 190 : 150) * 2 * (people > 4 ? 1.4 : 1) },
];
