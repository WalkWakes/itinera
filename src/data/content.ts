// Destination packs. Walt Disney World ships with the game; others arrive as downloadable packs.
// The live list comes from content/index.json in the GitHub repo, so new packs can be announced
// without an app update. The built-in list below is the fallback when offline.
export interface Pack {
  id: string;
  name: string;
  region: string;
  blurb: string;
  sizeMb: number;
  hue: string;
  status: 'built-in' | 'available' | 'coming-soon';
  version?: string;
  eta?: string;
  url?: string;
}

export const BUILT_IN_PACKS: Pack[] = [
  { id: 'wdw', name: 'Walt Disney World', region: 'Orlando, FL', blurb: '4 parks, 31 places to stay, flights into MCO and Sanford.', sizeMb: 1.2, hue: '#5BA35A', status: 'built-in', version: '2027.1' },
  { id: 'uor', name: 'Universal Orlando', region: 'Orlando, FL', blurb: '4 parks including Epic Universe and Volcano Bay, 11 hotels, Express Pass and annual passes.', sizeMb: 0.9, hue: '#4F7F94', status: 'built-in', version: '2027.1' },
  { id: 'dcl', name: 'Disney Cruise Line', region: 'Port Canaveral and beyond', blurb: 'Ships, itineraries, stateroom categories and port adventures.', sizeMb: 1.1, hue: '#2C8C99', status: 'coming-soon', eta: 'Future update' },
  { id: 'dlr', name: 'Disneyland Resort', region: 'Anaheim, CA', blurb: 'Disneyland Park, Disney California Adventure and Downtown Disney.', sizeMb: 0.8, hue: '#E889B5', status: 'coming-soon', eta: 'Future update' },
  { id: 'ush', name: 'Universal Studios Hollywood', region: 'Los Angeles, CA', blurb: 'The theme park, Studio Tour and CityWalk.', sizeMb: 0.5, hue: '#C8642B', status: 'coming-soon', eta: 'Future update' },
];

const MANIFEST = 'https://raw.githubusercontent.com/WalkWakes/itinera/main/content/index.json';

export async function fetchPacks(): Promise<Pack[]> {
  try {
    const r = await fetch(MANIFEST, { cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { packs?: Pack[] };
    if (!Array.isArray(j.packs)) throw new Error('bad manifest');
    // Built-in data always wins for packs shipped with the app.
    const ids = new Set(j.packs.map((p) => p.id));
    const builtIn = BUILT_IN_PACKS.filter((p) => p.status === 'built-in');
    const builtInIds = new Set(builtIn.map((p) => p.id));
    return [...builtIn, ...j.packs.filter((p) => !builtInIds.has(p.id)), ...BUILT_IN_PACKS.filter((p) => !ids.has(p.id) && p.status !== 'built-in')];
  } catch {
    return BUILT_IN_PACKS;
  }
}
