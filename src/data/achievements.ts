import type { SaveSlot, Trip } from '../state/store';
import { contextOf, SCENARIOS } from './scenarios';

export interface Achievement { id: string; name: string; desc: string; icon: string; xp: number; hidden?: boolean; check: (s: SaveSlot, t?: Trip) => boolean; }

const booked = (s: SaveSlot) => s.trips.filter((t) => t.done);

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-trip', name: 'Bon Voyage', desc: 'Book your first trip.', icon: 'plane', xp: 50, check: (s) => booked(s).length >= 1 },
  { id: 'five-trips', name: 'Frequent Planner', desc: 'Book 5 trips.', icon: 'flag', xp: 100, check: (s) => booked(s).length >= 5 },
  { id: 'under-budget', name: 'Penny Wise', desc: 'Book a trip under budget.', icon: 'check', xp: 50, check: (_s, t) => !!t && t.budget !== null && contextOf(t).c.total <= t.budget },
  { id: 'first-scenario', name: 'Hired!', desc: 'Finish your first scenario.', icon: 'users', xp: 50, check: (s) => Object.keys(s.scenarioStars).length >= 1 },
  { id: 'three-stars', name: 'Five-Star Agent', desc: 'Earn 3 stars on a scenario.', icon: 'star', xp: 100, check: (s) => Object.values(s.scenarioStars).some((n) => n >= 3) },
  { id: 'all-scenarios', name: 'Fully Booked', desc: 'Finish every scenario.', icon: 'rank', xp: 300, check: (s) => SCENARIOS.every((x) => s.scenarioStars[x.id]) },
  { id: 'perfect', name: 'Perfectionist', desc: '3 stars on every scenario.', icon: 'sparkle', xp: 500, check: (s) => SCENARIOS.every((x) => (s.scenarioStars[x.id] ?? 0) >= 3) },
  { id: 'deluxe', name: 'Living Large', desc: 'Stay at a Deluxe resort.', icon: 'bed', xp: 50, check: (_s, t) => !!t && contextOf(t).resort?.category === 'Deluxe' },
  { id: 'monorail', name: 'Highway in the Sky', desc: 'Stay at a monorail resort.', icon: 'sparkle', xp: 50, check: (_s, t) => !!t && !!contextOf(t).resort?.transport.includes('Monorail') },
  { id: 'skyliner', name: 'Gondola Life', desc: 'Stay at a Skyliner resort.', icon: 'sparkle', xp: 50, check: (_s, t) => !!t && !!contextOf(t).resort?.transport.includes('Skyliner') },
  { id: 'local', name: 'Local Legend', desc: 'Plan a drive-in trip.', icon: 'car', xp: 40, check: (_s, t) => !!t && t.homeCity === 'LOCAL' },
  { id: 'big-group', name: 'Party of Seven', desc: 'Book a trip for 7 or more.', icon: 'users', xp: 60, check: (_s, t) => !!t && t.guests.length >= 7 },
  { id: 'week', name: 'Week Away', desc: 'Book a trip of 7+ nights.', icon: 'flag', xp: 60, check: (_s, t) => !!t && t.nights >= 7 },
  { id: 'first-class', name: 'Window Seat Royalty', desc: 'Fly first class.', icon: 'plane', xp: 60, check: (_s, t) => !!t && t.cabin === 'first' && !!t.outboundId },
  { id: 'hopper', name: 'Hop To It', desc: 'Buy Park Hopper tickets.', icon: 'ticket', xp: 40, check: (_s, t) => !!t?.ticket?.hopper },
  { id: 'agency-open', name: 'Open for Business', desc: 'Open your travel agency.', icon: 'home', xp: 40, check: (s) => s.agency.started },
  { id: 'five-star', name: 'Five-Star Service', desc: 'Get a 5-star review from a client.', icon: 'star', xp: 120, check: (s) => s.agency.reviews.some((r) => r.stars === 5) },
  { id: 'ten-reviews', name: 'Word of Mouth', desc: 'Collect 10 client reviews.', icon: 'users', xp: 150, check: (s) => s.agency.reviews.length >= 10 },
  { id: 'storefront', name: 'Main Street', desc: 'Grow your agency to a Storefront.', icon: 'home', xp: 200, check: (s) => s.agency.prestige >= 900 },
  { id: 'vip', name: 'Velvet Rope', desc: 'Get 4+ stars from a VIP client.', icon: 'sparkle', xp: 200, check: (s) => s.agency.reviews.some((r) => r.vip && r.stars >= 4) },
  { id: 'upgrade', name: 'Investing in Yourself', desc: 'Buy your first agency upgrade.', icon: 'rank', xp: 60, check: (s) => s.agency.upgrades.length >= 1 },
  { id: 'universal', name: 'Welcome to Universal', desc: 'Book a Universal Orlando trip.', icon: 'ticket', xp: 60, check: (_s, t) => !!t && t.destination === 'uor' },
  { id: 'fl-local', name: 'Sunshine State Saver', desc: 'Book a trip with Florida resident pricing.', icon: 'check', xp: 50, check: (_s, t) => !!t && t.flResident },
  { id: 'passholder', name: 'Passholder Perks', desc: 'Book a trip where someone has an annual pass.', icon: 'star', xp: 50, check: (_s, t) => !!t && Object.keys(t.passes ?? {}).length > 0 },
  { id: 'shopper', name: 'Window Shopping', desc: 'Buy your first Career unlock.', icon: 'star', xp: 40, check: (s) => s.stats.purchases >= 1 },
  { id: 'collector', name: 'Collector', desc: 'Own 20 Career unlocks.', icon: 'rank', xp: 150, check: (s) => s.unlocks.length >= 20 },
  { id: 'themes', name: 'Interior Designer', desc: 'Try 4 different themes.', icon: 'gear', xp: 40, check: (s) => s.stats.themesTried.length >= 4 },
  { id: 'night-owl', name: 'Night Owl', desc: 'Book a trip after 11 PM.', icon: 'star', xp: 40, hidden: true, check: (_s, t) => !!t && (new Date().getHours() >= 23 || new Date().getHours() < 4) },
];
