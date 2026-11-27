import type { Trip } from '../state/store';
import { resortById, quoteStay } from '../data/resorts';
import { quotePlan } from '../data/tickets';
import { flightById, flightTotal, TRANSPORT } from '../data/travel';
import { addDays } from '../data/seasons';

export const roomsNeeded = (guests: number, sleeps: number) => Math.max(1, Math.ceil(guests / sleeps));
export const checkOut = (t: Trip) => addDays(t.checkIn, t.nights);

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
  const hotel = resort && room ? quoteStay(resort, room, t.checkIn, t.nights).total * roomsNeeded(t.guests.length, room.sleeps) : 0;
  const tr = TRANSPORT.find((x) => x.id === t.transport);
  const transport = tr
    ? Math.round(tr.quote({ nights: t.nights, people: t.guests.length, from: t.homeCity === 'LOCAL' ? 'LOCAL' : t.arriveAirport, parkingPerNight: resort?.parking ?? 20 }))
    : 0;
  const tickets = t.ticket && t.ticket.dates.length ? Math.round(quotePlan(t.ticket.dates, t.ticket.hopper, t.ticket.waterPark, ages).total) : 0;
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
