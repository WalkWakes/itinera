import type { Trip } from '../state/store';
import { resortById, quoteStay } from '../data/resorts';
import { ticketQuote } from './tickets';
import { passById, floridaRoomDiscount, passRoomDiscount } from '../data/passes';
import type { Resort } from '../data/resorts';
import { flightById, flightTotal, TRANSPORT } from '../data/travel';
import { addDays } from '../data/seasons';

export const roomsNeeded = (guests: number, sleeps: number) => Math.max(1, Math.ceil(guests / sleeps));
export const checkOut = (t: Trip) => addDays(t.checkIn, t.nights);

/** Best room discount this party qualifies for: Florida resident or an annual pass (they don't stack). */
export function roomDiscount(t: Trip, r: Resort): { pct: number; label: string } {
  let best = { pct: 0, label: '' };
  if (t.flResident) {
    const fl = floridaRoomDiscount(r.dest, r.category, t.nights, t.checkIn);
    if (fl > best.pct) best = { pct: fl, label: 'Florida resident rate' };
  }
  for (const gp of Object.values(t.passes ?? {})) {
    const p = passById(gp.id);
    if (!p || p.dest !== r.dest || (p.flOnly && !t.flResident)) continue;
    const d = passRoomDiscount(p, r.category, t.checkIn);
    if (d > best.pct) best = { pct: d, label: 'Annual Passholder rate' };
  }
  return best;
}

export interface Breakdown { flights: number; transport: number; hotel: number; tickets: number; total: number; }

export function tripFlights(t: Trip) {
  return {
    out: flightById(t.outboundId, t.homeCity, t.arriveAirport, t.checkIn, 'out'),
    ret: flightById(t.returnId, t.homeCity, t.arriveAirport, checkOut(t), 'ret'),
  };
}

export function costOf(t: Trip): Breakdown {
  const ages = t.guests.map((g) => g.age);
  const { out, ret } = tripFlights(t);
  const flights = (out ? flightTotal(out, t.cabin, ages, t.bags).total : 0) + (ret ? flightTotal(ret, t.cabin, ages, t.bags).total : 0);
  const resort = resortById(t.resortId);
  const room = resort?.rooms.find((r) => r.id === t.roomId);
  const hotel = resort && room ? quoteStay(resort, room, t.checkIn, t.nights, roomDiscount(t, resort).pct).total * roomsNeeded(t.guests.length, room.sleeps) : 0;
  const tr = TRANSPORT.find((x) => x.id === t.transport);
  const transport = tr
    ? Math.round(tr.quote({ nights: t.nights, people: t.guests.length, from: t.homeCity === 'LOCAL' ? 'LOCAL' : t.arriveAirport, parkingPerNight: resort?.parking ?? 20 }))
    : 0;
  const tickets = Math.round(ticketQuote(t).total);
  return { flights, transport, hotel, tickets, total: flights + transport + hotel + tickets };
}

/** Which plan steps have something booked. Steps are complete by content, not by the order you visit them. */
export function stepDone(t: Trip) {
  const local = t.homeCity === 'LOCAL';
  return {
    'plan-setup': true,
    'plan-flights': local || (!!t.outboundId && !!t.returnId),
    'plan-transport': !!t.transport,
    'plan-hotel': !!t.resortId && !!t.roomId,
    'plan-tickets': !!t.ticket && t.ticket.dates.length > 0,
    'plan-review': t.done,
  } as Record<string, boolean>;
}

export const money = (n: number, cents = false) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0 });
