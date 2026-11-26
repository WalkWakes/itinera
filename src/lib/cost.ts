import type { Trip } from '../state/store';
import { resortById, quoteStay } from '../data/resorts';
import { quoteTickets } from '../data/tickets';
import { searchFlights, flightTotal, TRANSPORT } from '../data/travel';

export const roomsNeeded = (guests: number, sleeps: number) => Math.max(1, Math.ceil(guests / sleeps));

export interface Breakdown { flights: number; transport: number; hotel: number; tickets: number; total: number; }

export function findFlight(t: Trip) {
  if (!t.flightId) return null;
  return searchFlights(t.homeCity, t.arriveAirport, t.checkIn).find((f) => f.id === t.flightId) ?? null;
}

export function costOf(t: Trip): Breakdown {
  const ages = t.guests.map((g) => g.age);
  const f = findFlight(t);
  const flights = f ? flightTotal(f, t.cabin, ages, t.bags).total : 0;
  const resort = resortById(t.resortId);
  const room = resort?.rooms.find((r) => r.id === t.roomId) ?? resort?.rooms[0];
  const hotel = resort && room ? quoteStay(resort, room, t.checkIn, t.nights).total * roomsNeeded(t.guests.length, room.sleeps) : 0;
  const tr = TRANSPORT.find((x) => x.id === t.transport);
  const transport = tr
    ? Math.round(tr.quote({ nights: t.nights, people: t.guests.length, from: t.homeCity === 'LOCAL' ? 'LOCAL' : t.arriveAirport, parkingPerNight: resort?.parking ?? 20 }))
    : 0;
  const tickets = t.ticket ? Math.round(quoteTickets(t.checkIn, t.ticket.days, t.ticket.hopper, t.ticket.waterPark, ages).total) : 0;
  return { flights, transport, hotel, tickets, total: flights + transport + hotel + tickets };
}

export const money = (n: number, cents = false) =>
  n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0 });
