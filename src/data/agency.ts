// The travel agency: what clients want, how you find out, and who walks in the door.
import { addDays } from './seasons';
import { ORIGINS, originBy } from './travel';

export type WantId =
  | 'castle' | 'starwars' | 'epcot-food' | 'animals' | 'pool' | 'luxury' | 'cheap' | 'walkless' | 'rest'
  | 'max-parks' | 'nonstop' | 'no-early' | 'arrive-early' | 'comfort' | 'big-room' | 'together'
  | 'potter' | 'nintendo' | 'coasters' | 'volcano' | 'minions' | 'express';
export type Dest = 'wdw' | 'uor';

export type QuestionId = 'musts' | 'stay' | 'pace' | 'travel' | 'budget' | 'kids' | 'dislikes';

export interface WantDef { id: WantId; label: string; q: QuestionId; line: (n: string) => string; good: (n: string) => string; bad: (n: string) => string; }

export const WANTS: Record<WantId, WantDef> = {
  castle: { id: 'castle', label: 'Magic Kingdom day', q: 'musts', line: (n) => `${n} has been talking about the castle and the fireworks for months.`, good: (n) => `${n} watched the fireworks over the castle and teared up.`, bad: (n) => `${n} kept asking when they'd see the castle. They never did.` },
  starwars: { id: 'starwars', label: "Galaxy's Edge", q: 'musts', line: (n) => `${n} is obsessed with Star Wars. Galaxy's Edge is non-negotiable.`, good: (n) => `${n} flew the Millennium Falcon and won't stop talking about it.`, bad: (n) => `No Hollywood Studios day. ${n} is crushed about missing Galaxy's Edge.` },
  'epcot-food': { id: 'epcot-food', label: 'EPCOT food and festivals', q: 'musts', line: (n) => `${n} wants to eat their way around the World Showcase.`, good: (n) => `${n} ate around the world at EPCOT. Best day of the trip, apparently.`, bad: (n) => `${n} really wanted EPCOT's food booths. No EPCOT day.` },
  animals: { id: 'animals', label: 'Animal Kingdom safari', q: 'musts', line: (n) => `${n} loves animals. The safari is a must.`, good: (n) => `${n} saw giraffes up close on the safari!`, bad: (n) => `${n} asked about the safari every single day.` },
  pool: { id: 'pool', label: 'A great resort pool', q: 'stay', line: (n) => `${n} wants a really fun pool. Like, slides.`, good: (n) => `${n} spent a perfect afternoon at the resort pool.`, bad: (n) => `${n} called the pool "a big bathtub."` },
  luxury: { id: 'luxury', label: 'A fancy resort', q: 'stay', line: (n) => `${n} has always wanted to stay somewhere really nice. Deluxe.`, good: (n) => `${n} loved the lobby, the room, the robes... all of it.`, bad: (n) => `${n} expected something nicer than this resort.` },
  cheap: { id: 'cheap', label: 'Saving money', q: 'budget', line: (n) => `${n} watches every dollar. Coming in under budget really matters.`, good: (n) => `${n} was thrilled the trip came in well under budget.`, bad: (n) => `${n} winced at the final bill.` },
  walkless: { id: 'walkless', label: 'Short trips to the parks', q: 'pace', line: (n) => `${n} doesn't do long bus rides or lots of walking.`, good: (n) => `${n} loved how quick it was to get to the parks.`, bad: (n) => `Another long ride to the park. ${n} is worn out.` },
  rest: { id: 'rest', label: 'A day off to rest', q: 'pace', line: (n) => `${n} needs a slow day in the middle or they'll melt down.`, good: (n) => `The rest day saved ${n}. Everyone recharged.`, bad: (n) => `No break all trip. ${n} hit a wall by day three.` },
  'max-parks': { id: 'max-parks', label: 'As many park days as possible', q: 'pace', line: (n) => `${n} wants to be in a park every single day.`, good: (n) => `${n} squeezed in a park every day. Mission accomplished.`, bad: (n) => `${n} kept asking why they weren't in a park.` },
  nonstop: { id: 'nonstop', label: 'Nonstop flights', q: 'travel', line: (n) => `${n} hates layovers. Nonstop only, please.`, good: (n) => `Nonstop both ways. ${n} was happy.`, bad: (n) => `${n} spent the layover complaining.` },
  'no-early': { id: 'no-early', label: 'No early flights', q: 'travel', line: (n) => `${n} is not a morning person. No crack-of-dawn flights.`, good: (n) => `${n} slept in before the flight. Big win.`, bad: (n) => `That early flight put ${n} in a mood all day.` },
  'arrive-early': { id: 'arrive-early', label: 'Land before noon', q: 'travel', line: (n) => `${n} wants to land early and not waste day one.`, good: (n) => `Landed early, so ${n} got a bonus afternoon of fun.`, bad: (n) => `${n} felt like they wasted the first day traveling.` },
  comfort: { id: 'comfort', label: 'Comfy plane seats', q: 'travel', line: (n) => `${n} is tall and can't do cramped seats.`, good: (n) => `${n} stretched out with extra legroom.`, bad: (n) => `${n}'s knees were in the seat in front the whole flight.` },
  'big-room': { id: 'big-room', label: 'A roomy room', q: 'stay', line: (n) => `${n} gets claustrophobic. The room needs space.`, good: (n) => `${n} loved having room to spread out.`, bad: (n) => `${n} felt squished in that room.` },
  potter: { id: 'potter', label: 'The Wizarding World', q: 'musts', line: (n) => `${n} is a huge Harry Potter fan. Riding the Hogwarts Express is the dream.`, good: (n) => `${n} rode the Hogwarts Express between Hogsmeade and Diagon Alley. Pure magic.`, bad: (n) => `${n} never made it to the Wizarding World. Heartbreaking.` },
  nintendo: { id: 'nintendo', label: 'Super Nintendo World', q: 'musts', line: (n) => `${n} wants to punch blocks in Super Nintendo World at Epic Universe.`, good: (n) => `${n} raced Mario Kart and collected every key in Super Nintendo World!`, bad: (n) => `No Epic Universe day. ${n} missed Super Nintendo World.` },
  coasters: { id: 'coasters', label: 'Big roller coasters', q: 'musts', line: (n) => `${n} lives for roller coasters. VelociCoaster, Hulk, all of it.`, good: (n) => `${n} rode VelociCoaster three times and screamed every time.`, bad: (n) => `${n} wanted the big coasters at Islands of Adventure. Didn't happen.` },
  volcano: { id: 'volcano', label: 'Volcano Bay water park', q: 'musts', line: (n) => `${n} wants a day at Volcano Bay.`, good: (n) => `${n} floated the lazy river and braved the volcano slide at Volcano Bay.`, bad: (n) => `${n} kept asking about the volcano water park.` },
  minions: { id: 'minions', label: 'Minion Land', q: 'musts', line: (n) => `${n} loves the Minions more than anything.`, good: (n) => `${n} met the Minions and got a banana-shaped treat.`, bad: (n) => `${n} cried because there was no Universal Studios day for the Minions.` },
  express: { id: 'express', label: 'Skipping the lines', q: 'pace', line: (n) => `${n} refuses to wait in long lines. Whatever it takes.`, good: (n) => `Express Pass meant ${n} breezed past the lines all day.`, bad: (n) => `${n} spent hours in standby lines and was miserable.` },
  together: { id: 'together', label: 'Everyone in one room', q: 'stay', line: (n) => `${n} really wants the whole family in one room together.`, good: (n) => `${n} loved having everyone together in one room.`, bad: (n) => `${n} hated splitting the family across rooms.` },
};

export const QUESTIONS: { id: QuestionId; text: string }[] = [
  { id: 'musts', text: "What's the one thing everyone's dying to do?" },
  { id: 'stay', text: 'What kind of place do you picture staying at?' },
  { id: 'pace', text: 'How do you like to pace a vacation?' },
  { id: 'travel', text: 'How do you all feel about flying?' },
  { id: 'budget', text: 'How firm is the budget?' },
  { id: 'kids', text: 'Tell me about the kids.' },
  { id: 'dislikes', text: 'Is there anything that would ruin this trip?' },
];

export type Voice = 'cheery' | 'blunt' | 'anxious' | 'fancy';
export interface Member { id: string; name: string; age: number; color: string; wants: { id: WantId; w: 1 | 2 }[]; }
export interface ClientResult { stars: number; happiness: Record<string, number>; avg: number; commission: number; tip: number; quote: string; quoteBy: string; prestige: number; total: number; }
export interface Client {
  id: string;
  destination?: Dest;
  featured: string | null;
  family: string;
  hook: string;
  intro: string;
  voice: Voice;
  homeCity: string;
  checkIn: string;
  nights: number;
  budget: number;
  softBudget: boolean;
  members: Member[];
  arrived: string;
  deadline: string;
  status: 'inbox' | 'talking' | 'planning' | 'done' | 'left' | 'declined';
  asked: QuestionId[];
  revealed: string[]; // `${memberId}:${wantId}`
  chat: { q: QuestionId; a: string }[];
  tripId: string | null;
  result: ClientResult | null;
  vip: boolean;
}

// ---------- Seeded randomness ----------
export function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

const COLORS = ['#4FB3BF', '#EE7D6B', '#F6C945', '#B9A6E0', '#8FB78A', '#E889B5', '#C8642B', '#5FB7D4', '#7C8A3E'];
const SURNAMES = ['Garcia', 'Patel', 'Johnson', 'Kim', 'Okafor', 'Murphy', 'Nguyen', 'Silva', 'Cohen', 'Rossi', 'Haddad', 'Larsen', 'Brooks', 'Tanaka', 'Mendez', 'Walsh', 'Ibrahim', 'Novak', 'Reyes', 'Chen', 'Fischer', 'Dubois', 'Ortiz', 'Sato'];
const ADULT = ['Maria', 'James', 'Aisha', 'David', 'Lena', 'Marcus', 'Priya', 'Tom', 'Grace', 'Omar', 'Hannah', 'Luis', 'Nina', 'Chris', 'Fatima', 'Ryan', 'Sofia', 'Ben', 'Keiko', 'Andre'];
const KID = ['Mia', 'Leo', 'Ava', 'Noah', 'Zoe', 'Eli', 'Ivy', 'Max', 'Luna', 'Sam', 'Ruby', 'Jack', 'Nora', 'Theo', 'Isla', 'Kai'];
const SENIOR = ['Ruth', 'Walter', 'Gloria', 'Frank', 'Esther', 'Harold', 'June', 'Bernard'];

const POOLS: Record<Dest, { kid: WantId[]; teen: WantId[]; adult: WantId[]; senior: WantId[] }> = {
  wdw: {
    kid: ['castle', 'animals', 'pool', 'castle', 'starwars'],
    teen: ['starwars', 'max-parks', 'pool', 'epcot-food'],
    adult: ['cheap', 'luxury', 'walkless', 'epcot-food', 'nonstop', 'no-early', 'arrive-early', 'comfort', 'big-room', 'together', 'rest', 'castle'],
    senior: ['walkless', 'rest', 'comfort', 'luxury', 'epcot-food', 'together'],
  },
  uor: {
    kid: ['nintendo', 'minions', 'volcano', 'pool', 'potter'],
    teen: ['coasters', 'potter', 'nintendo', 'express', 'max-parks'],
    adult: ['cheap', 'luxury', 'walkless', 'potter', 'express', 'nonstop', 'no-early', 'arrive-early', 'comfort', 'big-room', 'together', 'coasters', 'rest'],
    senior: ['walkless', 'rest', 'comfort', 'potter', 'express', 'together'],
  },
};

function wantsFor(r: () => number, age: number, n: number, dest: Dest): Member['wants'] {
  const P = POOLS[dest];
  const pool = age < 7 ? [...P.kid, 'rest' as WantId] : age < 13 ? P.kid : age < 20 ? P.teen : age >= 65 ? P.senior : P.adult;
  const out: Member['wants'] = [];
  while (out.length < n) {
    const w = pick(r, pool);
    if (!out.some((x) => x.id === w)) out.push({ id: w, w: out.length === 0 ? 2 : 1 });
  }
  return out;
}

type Template = { key: string; label: string; ages: number[]; minPrestige: number; vip?: boolean; nights: [number, number] };
const TEMPLATES: Template[] = [
  { key: 'couple', label: 'a couple', ages: [31, 30], minPrestige: 0, nights: [3, 5] },
  { key: 'young', label: 'a young family', ages: [34, 33, 6, 4], minPrestige: 0, nights: [4, 6] },
  { key: 'family', label: 'a family', ages: [42, 40, 12, 9], minPrestige: 0, nights: [4, 6] },
  { key: 'friends', label: 'a group of friends', ages: [24, 25, 23], minPrestige: 0, nights: [3, 4] },
  { key: 'teens', label: 'a family with teens', ages: [47, 45, 16, 14], minPrestige: 300, nights: [5, 6] },
  { key: 'multigen', label: 'three generations', ages: [70, 68, 41, 39, 10, 7], minPrestige: 900, nights: [5, 7] },
  { key: 'honeymoon', label: 'honeymooners', ages: [29, 28], minPrestige: 300, nights: [5, 7] },
  { key: 'reunion', label: 'a big family reunion', ages: [66, 64, 38, 36, 35, 12, 9, 6], minPrestige: 2000, nights: [5, 7] },
  { key: 'vip', label: 'VIP clients', ages: [52, 49, 15], minPrestige: 2000, vip: true, nights: [5, 7] },
];

const HOOKS: Record<string, string[]> = {
  couple: ['Our first trip together!', 'We need a getaway, badly.', 'Celebrating our 10th anniversary.'],
  young: ["Our kids' first time at Disney!", 'Can we survive Disney with a 4-year-old?', 'The kids think we are going to the dentist. Surprise!'],
  family: ['Spring break, finally.', 'The kids picked Disney over the beach.', "We've saved for this for three years."],
  friends: ['College friends reunion trip!', 'Bachelorette weekend, Disney style.', 'We are adults. We want churros.'],
  teens: ["Last family trip before our oldest leaves for college.", 'Our teens claim Disney is "for kids." Prove them wrong.'],
  multigen: ["Grandma's 70th birthday trip!", 'Three generations, one vacation. Help.'],
  honeymoon: ['We just got married!', 'Honeymoon. Make it magical.'],
  reunion: ['The whole family. All of us. Good luck.', 'Family reunion: 8 people, 8 opinions.'],
  vip: ['Money is not the issue. Perfection is.', 'We were told you are the best. Show us.'],
};

const INTRO: Record<Voice, (lead: string, hook: string, line: string) => string> = {
  cheery: (l, h, line) => `Hi! This is ${l}. ${h} ${line} We're so excited!`,
  blunt: (l, h, line) => `${l} here. ${h} ${line} Let's keep this simple.`,
  anxious: (l, h, line) => `Hi, um, it's ${l}. ${h} ${line} I'm a little stressed about planning it all.`,
  fancy: (l, h, line) => `Good afternoon. ${l} speaking. ${h} ${line} I trust you'll handle the details.`,
};

/** Rough cost of a sensible trip, used to set client budgets. */
export function estimateCost(ages: number[], nights: number, homeCity: string, tier: 0 | 1 | 2, dest: Dest = 'wdw') {
  const nightly = (dest === 'uor' ? [150, 260, 460] : [230, 340, 620])[tier];
  const rooms = Math.ceil(ages.length / (tier === 0 ? 4 : 5));
  const hotel = nightly * nights * rooms * 1.13;
  const ticketDays = Math.max(1, nights - 1);
  const tickets = (ages.filter((a) => a >= 3).length) * (155 * Math.min(ticketDays, 3) + 40 * Math.max(0, ticketDays - 3)) * 1.065;
  const miles = originBy(homeCity).miles;
  const flights = homeCity === 'LOCAL' ? 120 : ages.filter((a) => a >= 2).length * 2 * (55 + miles * 0.14) + ages.length * 40;
  return Math.round(hotel + tickets + flights + 150);
}

/** Map any in-game date into the 2027 pricing calendar. */
export function tripDateFrom(gameDay: string, offset: number) {
  let d = addDays(gameDay, offset);
  while (d > '2027-12-20') d = addDays(d, -364);
  if (d < '2027-01-04') d = '2027-01-04';
  return d;
}

export function generateClient(seed: string, gameDay: string, prestige: number, reputation: number, upgrades: string[], avoid: string[] = [], dests: Dest[] = ['wdw']): Client {
  const r = rng(seed);
  const destination: Dest = dests[Math.floor(r() * dests.length)];
  const options = TEMPLATES.filter((t) => t.minPrestige <= prestige);
  const t = pick(r, options);
  const free = SURNAMES.filter((n) => !avoid.includes(n));
  const family = pick(r, free.length ? free : SURNAMES);
  const used = new Set<string>();
  const nameFor = (age: number) => {
    const list = age < 13 ? KID : age >= 65 ? SENIOR : ADULT;
    let n = pick(r, list);
    for (let i = 0; i < 8 && used.has(n); i++) n = pick(r, list);
    used.add(n);
    return n;
  };
  const members: Member[] = t.ages.map((base, i) => {
    const age = Math.max(1, base + Math.round((r() - 0.5) * (base < 18 ? 4 : 10)));
    return { id: `m${i}`, name: nameFor(age), age, color: COLORS[i % COLORS.length], wants: wantsFor(r, age, i < 2 ? 2 + (r() < 0.4 ? 1 : 0) : 1 + (r() < 0.5 ? 1 : 0), destination) };
  });
  const homes = ORIGINS.filter((o) => o.code !== 'LOCAL');
  const homeCity = r() < 0.12 ? 'LOCAL' : pick(r, homes).code;
  const nights = t.nights[0] + Math.floor(r() * (t.nights[1] - t.nights[0] + 1));
  const checkIn = tripDateFrom(gameDay, 35 + Math.floor(r() * 110));
  const wantsLux = members.some((m) => m.wants.some((w) => w.id === 'luxury'));
  const tier = t.vip ? 2 : wantsLux ? (r() < 0.5 ? 2 : 1) : r() < 0.55 ? 0 : 1;
  const repFactor = 0.9 + Math.min(5, Math.max(0, reputation)) * 0.03;
  const mkt = upgrades.includes('marketing') ? 1.12 : 1;
  const budget = Math.round((estimateCost(members.map((m) => m.age), nights, homeCity, tier, destination) * (0.88 + r() * 0.3) * repFactor * mkt) / 50) * 50;
  const voice = pick(r, ['cheery', 'blunt', 'anxious', 'fancy'] as Voice[]);
  const hook = pick(r, HOOKS[t.key]);
  const lead = members[0];
  const other = members[1] ?? lead;
  const first = other.wants[0];
  const days = 3 + Math.floor(r() * 3) + (upgrades.includes('assistant') ? 2 : 0);
  const from = `${homeCity === 'LOCAL' ? 'driving in from nearby' : `flying from ${originBy(homeCity).city}`}, headed to ${destination === 'uor' ? 'Universal Orlando' : 'Disney World'}`;
  return {
    id: `c-${seed}`, destination, featured: null, family, hook, voice, homeCity, checkIn, nights, budget, softBudget: r() < 0.35, members,
    intro: INTRO[voice](`${lead.name} ${family}`, hook, `We're ${t.label}, ${members.length} of us, ${from}. ${WANTS[first.id].line(other.name)}`),
    arrived: gameDay, deadline: addDays(gameDay, days), status: 'inbox', asked: [], chat: [], revealed: [`${other.id}:${first.id}`], tripId: null, result: null, vip: !!t.vip,
  };
}

// ---------- Seasons ----------
export interface Season { id: string; name: string; start: string; end: string; featured: (Omit<Client, 'status' | 'asked' | 'tripId' | 'result' | 'revealed' | 'deadline' | 'chat'> & { reveal: string[]; replyDays: number })[]; }

const M = (id: string, name: string, age: number, color: string, wants: Member['wants']): Member => ({ id, name, age, color, wants });

export const SEASONS: Season[] = [
  {
    id: 'y1-spring', name: 'Year 1 · Spring', start: '2027-03-01', end: '2027-05-31',
    featured: [
      {
        id: 'f-hendersons', destination: 'wdw', featured: 'y1-spring', family: 'Henderson', voice: 'cheery', vip: false, hook: 'Our first ever Disney trip!', homeCity: 'ATL', checkIn: '2027-05-03', nights: 4, budget: 5600, softBudget: true, arrived: '2027-03-01', replyDays: 6,
        intro: "Hi! This is Dana Henderson. Our first ever Disney trip! It's me, my husband Mark, and our kids Ava (8) and Leo (5), flying from Atlanta. Ava has been talking about the castle nonstop.",
        members: [M('m0', 'Dana', 39, '#EE7D6B', [{ id: 'cheap', w: 2 }, { id: 'together', w: 1 }]), M('m1', 'Mark', 41, '#4FB3BF', [{ id: 'walkless', w: 1 }, { id: 'starwars', w: 1 }]), M('m2', 'Ava', 8, '#F6C945', [{ id: 'castle', w: 2 }, { id: 'pool', w: 1 }]), M('m3', 'Leo', 5, '#B9A6E0', [{ id: 'rest', w: 2 }, { id: 'animals', w: 1 }])],
        reveal: ['m2:castle'],
      },
      {
        id: 'f-riveras', destination: 'wdw', featured: 'y1-spring', family: 'Rivera', voice: 'blunt', vip: false, hook: 'Quick staycation.', homeCity: 'LOCAL', checkIn: '2027-04-16', nights: 2, budget: 1700, softBudget: false, arrived: '2027-03-08', replyDays: 4,
        intro: "Marco Rivera. We live 20 minutes away. Two nights, two parks, done. My wife Elena wants EPCOT.",
        members: [M('m0', 'Marco', 33, '#C8642B', [{ id: 'cheap', w: 2 }, { id: 'max-parks', w: 1 }]), M('m1', 'Elena', 32, '#E889B5', [{ id: 'epcot-food', w: 2 }, { id: 'pool', w: 1 }])],
        reveal: ['m1:epcot-food'],
      },
      {
        id: 'f-priya-sam', destination: 'wdw', featured: 'y1-spring', family: 'Shah', voice: 'fancy', vip: false, hook: 'We just got married.', homeCity: 'BOS', checkIn: '2027-06-14', nights: 6, budget: 11500, softBudget: true, arrived: '2027-03-22', replyDays: 5,
        intro: "Good afternoon, Priya Shah speaking. My husband Sam and I just got married. We'd like our honeymoon to feel special. I've always wanted to stay somewhere truly nice.",
        members: [M('m0', 'Priya', 29, '#E889B5', [{ id: 'luxury', w: 2 }, { id: 'epcot-food', w: 1 }, { id: 'no-early', w: 1 }]), M('m1', 'Sam', 31, '#5FB7D4', [{ id: 'starwars', w: 2 }, { id: 'nonstop', w: 1 }, { id: 'comfort', w: 1 }])],
        reveal: ['m0:luxury'],
      },
      {
        id: 'f-bakers', destination: 'wdw', featured: 'y1-spring', family: 'Baker', voice: 'anxious', vip: false, hook: 'We booked way too late.', homeCity: 'PHL', checkIn: '2027-04-05', nights: 5, budget: 8800, softBudget: false, arrived: '2027-04-02', replyDays: 3,
        intro: "Hi, um, it's Jess Baker. We booked way too late for spring break. Five of us from Philly. I really need us all in one room or I'll lose my mind.",
        members: [M('m0', 'Jess', 42, '#8FB78A', [{ id: 'together', w: 2 }, { id: 'cheap', w: 1 }]), M('m1', 'Tom', 44, '#4FB3BF', [{ id: 'arrive-early', w: 1 }, { id: 'walkless', w: 1 }]), M('m2', 'Max', 14, '#C8642B', [{ id: 'max-parks', w: 2 }, { id: 'starwars', w: 1 }]), M('m3', 'Lily', 11, '#F6C945', [{ id: 'pool', w: 1 }, { id: 'castle', w: 1 }]), M('m4', 'Ben', 7, '#B9A6E0', [{ id: 'animals', w: 2 }])],
        reveal: ['m0:together'],
      },
      {
        id: 'f-okafors', destination: 'wdw', featured: 'y1-spring', family: 'Okafor', voice: 'cheery', vip: false, hook: "Grandma Ada's 80th!", homeCity: 'ORD', checkIn: '2027-07-12', nights: 5, budget: 16000, softBudget: true, arrived: '2027-04-19', replyDays: 6,
        intro: "Hello! Ngozi Okafor here. It's my mother Ada's 80th, and seven of us are coming from Chicago. Mom can't walk very far anymore, so please keep that in mind!",
        members: [M('m0', 'Ada', 80, '#F6C945', [{ id: 'walkless', w: 2 }, { id: 'castle', w: 1 }, { id: 'comfort', w: 1 }]), M('m1', 'Ngozi', 50, '#EE7D6B', [{ id: 'together', w: 1 }, { id: 'epcot-food', w: 1 }]), M('m2', 'Chidi', 52, '#4FB3BF', [{ id: 'nonstop', w: 1 }, { id: 'cheap', w: 1 }]), M('m3', 'Tolu', 24, '#8FB78A', [{ id: 'starwars', w: 1 }]), M('m4', 'Kemi', 19, '#E889B5', [{ id: 'pool', w: 1 }]), M('m5', 'Obi', 9, '#C8642B', [{ id: 'animals', w: 1 }]), M('m6', 'Zara', 6, '#B9A6E0', [{ id: 'rest', w: 1 }, { id: 'castle', w: 1 }])],
        reveal: ['m0:walkless'],
      },
      {
        id: 'f-whitfields', destination: 'wdw', featured: 'y1-spring', family: 'Whitfield', voice: 'fancy', vip: true, hook: 'Only the best will do.', homeCity: 'LAX', checkIn: '2027-12-19', nights: 5, budget: 26000, softBudget: false, arrived: '2027-05-17', replyDays: 5,
        intro: "James Whitfield. My family wants a Christmas trip with the very best of everything. I'm told you're good. Prove it.",
        members: [M('m0', 'James', 48, '#5E6B8C', [{ id: 'comfort', w: 2 }, { id: 'luxury', w: 2 }]), M('m1', 'Claire', 46, '#E889B5', [{ id: 'walkless', w: 1 }, { id: 'no-early', w: 1 }]), M('m2', 'Olivia', 13, '#F6C945', [{ id: 'pool', w: 1 }, { id: 'max-parks', w: 1 }]), M('m3', 'Henry', 10, '#4FB3BF', [{ id: 'starwars', w: 2 }])],
        reveal: ['m0:luxury'],
      },
      {
        id: 'f-kowalskis', destination: 'uor', featured: 'y1-spring', family: 'Kowalski', voice: 'cheery', vip: false, hook: 'We are Harry Potter superfans.', homeCity: 'DTW', checkIn: '2027-05-17', nights: 4, budget: 6200, softBudget: true, arrived: '2027-03-04', replyDays: 5,
        intro: "Hi!! Anna Kowalski here. My whole family is obsessed with Harry Potter. We want to ride the Hogwarts Express more than anything. Flying from Detroit with my husband Piotr and our kids Zosia (11) and Kuba (8).",
        members: [M('m0', 'Anna', 40, '#B9A6E0', [{ id: 'potter', w: 2 }, { id: 'cheap', w: 1 }]), M('m1', 'Piotr', 42, '#4FB3BF', [{ id: 'coasters', w: 1 }, { id: 'walkless', w: 1 }]), M('m2', 'Zosia', 11, '#E889B5', [{ id: 'potter', w: 2 }, { id: 'nintendo', w: 1 }]), M('m3', 'Kuba', 8, '#F6C945', [{ id: 'minions', w: 1 }, { id: 'volcano', w: 1 }])],
        reveal: ['m0:potter'],
      },
      {
        id: 'f-coaster-crew', destination: 'uor', featured: 'y1-spring', family: 'Jackson', voice: 'blunt', vip: false, hook: 'Coaster weekend. No waiting.', homeCity: 'CLT', checkIn: '2027-04-23', nights: 3, budget: 3600, softBudget: false, arrived: '2027-03-29', replyDays: 4,
        intro: "Devon Jackson. Three of us, all coaster nerds, flying in from Charlotte for a long weekend. We hate lines.",
        members: [M('m0', 'Devon', 27, '#C8642B', [{ id: 'coasters', w: 2 }, { id: 'express', w: 1 }]), M('m1', 'Marcus', 26, '#5E6B8C', [{ id: 'express', w: 2 }, { id: 'nonstop', w: 1 }]), M('m2', 'Tia', 25, '#8FB78A', [{ id: 'nintendo', w: 1 }, { id: 'cheap', w: 1 }])],
        reveal: ['m1:express'],
      },
      {
        id: 'f-nintendo-bday', destination: 'uor', featured: 'y1-spring', family: 'Park', voice: 'anxious', vip: false, hook: "My son's 10th birthday. He only wants Mario.", homeCity: 'LOCAL', checkIn: '2027-06-08', nights: 2, budget: 2400, softBudget: true, arrived: '2027-05-03', replyDays: 5,
        intro: "Hi, it's Grace Park. We live in Orlando. My son Eli turns 10 and all he wants is Super Nintendo World. I'm worried about the crowds and the cost.",
        members: [M('m0', 'Grace', 38, '#E889B5', [{ id: 'cheap', w: 2 }, { id: 'walkless', w: 1 }]), M('m1', 'Eli', 10, '#F6C945', [{ id: 'nintendo', w: 2 }, { id: 'pool', w: 1 }]), M('m2', 'Hana', 6, '#5BA35A', [{ id: 'minions', w: 1 }, { id: 'rest', w: 1 }])],
        reveal: ['m1:nintendo'],
      },
    ],
  },
];

export function seasonFor(day: string) {
  return SEASONS.find((s) => day >= s.start && day <= s.end) ?? null;
}

/** Label like "Year 1 · Summer" for any in-game date, even past the last season with content. */
export function seasonLabel(day: string) {
  const d = new Date(day + 'T12:00:00');
  const m = d.getMonth();
  const name = m >= 2 && m <= 4 ? 'Spring' : m >= 5 && m <= 7 ? 'Summer' : m >= 8 && m <= 10 ? 'Fall' : 'Winter';
  const months = (d.getFullYear() - 2027) * 12 + m - 2;
  return `Year ${Math.floor(Math.max(0, months) / 12) + 1} · ${name}`;
}

export function featuredToClient(f: Season['featured'][number]): Client {
  const { reveal, replyDays, ...rest } = f;
  return { ...rest, status: 'inbox', asked: [], chat: [], revealed: reveal, tripId: null, result: null, deadline: addDays(f.arrived, replyDays) };
}

export const PRESTIGE_TIERS = [
  { name: 'Kitchen Table', at: 0, rent: 0, blurb: 'Just you, a laptop and big dreams.' },
  { name: 'Home Office', at: 300, rent: 150, blurb: 'Honeymooners and teens start calling.' },
  { name: 'Storefront', at: 900, rent: 450, blurb: 'Three-generation trips come your way.' },
  { name: 'Boutique Agency', at: 2000, rent: 900, blurb: 'VIPs and big reunions.' },
  { name: 'Flagship', at: 4000, rent: 1600, blurb: 'The best clients in the country.' },
  { name: 'Legendary', at: 8000, rent: 2500, blurb: 'Your name is on the door of every trip.' },
];

export function prestigeTier(p: number) {
  let i = 0;
  while (i < PRESTIGE_TIERS.length - 1 && p >= PRESTIGE_TIERS[i + 1].at) i++;
  const next = PRESTIGE_TIERS[i + 1];
  return { i, ...PRESTIGE_TIERS[i], next: next?.at ?? null, pct: next ? (p - PRESTIGE_TIERS[i].at) / (next.at - PRESTIGE_TIERS[i].at) : 1 };
}

export const UPGRADES = [
  { id: 'phone', name: 'Second phone line', cost: 1500, blurb: 'More clients call each day.' },
  { id: 'training', name: 'Client discovery course', cost: 2000, blurb: 'Ask one extra question in every client call.' },
  { id: 'partner-deluxe', name: 'Deluxe resort partnership', cost: 3000, blurb: 'Book Disney Deluxe resorts for clients.' },
  { id: 'partner-villa', name: 'Villa partnership', cost: 3500, blurb: 'Book Disney Vacation Club villas for clients.' },
  { id: 'partner-hotels', name: 'Partner hotel network', cost: 2500, blurb: 'Book the Swan, Dolphin and Four Seasons.' },
  { id: 'marketing', name: 'Social media campaign', cost: 2500, blurb: 'Clients arrive with bigger budgets.' },
  { id: 'partner-uor-signature', name: 'Universal Signature partnership', cost: 3000, blurb: 'Book Hard Rock, Portofino Bay, Royal Pacific and Helios Grand for clients.' },
  { id: 'assistant', name: 'Hire an assistant', cost: 5000, blurb: 'Clients wait 2 extra days for your call.' },
];

/** Which resort categories your agency can book for clients. */
export function agencyCanBook(category: string, upgrades: string[]) {
  if (category === 'Deluxe') return upgrades.includes('partner-deluxe');
  if (category === 'Deluxe Villa') return upgrades.includes('partner-villa');
  if (category === 'Partner') return upgrades.includes('partner-hotels');
  if (category === 'Signature Collection') return upgrades.includes('partner-uor-signature');
  return true;
}
