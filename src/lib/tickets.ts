// Everything a trip spends on park admission: tickets per guest (with Florida resident deals and annual passes),
// Universal Express, and tax.
import type { Trip } from '../state/store';
import { wdwRegular, TAX, CHILD_FACTOR, spanDays, windowFor, type ParkId } from '../data/tickets';
import { uorRegular, uorFlorida, expressPrice, hotelIncludesExpress, UOR_CHILD, type UorPark } from '../data/universal';
import { passById, WDW_FL_PRICES, WDW_FL_HOPPER } from '../data/passes';
import { seasonOf } from '../data/seasons';
import { resortById } from '../data/resorts';

export interface Line { label: string; amount: number; }
export interface GuestTickets { guestId: string; name: string; age: number; lines: Line[]; covered: string[]; blocked: string[]; passLine: Line | null; total: number; }
export interface TicketQuote { guests: GuestTickets[]; express: Line[]; expressTotal: number; subtotal: number; tax: number; total: number; flUsed: boolean; passUsed: boolean; notes: string[]; }

const sum = (l: Line[]) => l.reduce((n, x) => n + x.amount, 0);

export function ticketQuote(t: Trip): TicketQuote {
  const plan = t.ticket;
  const empty: TicketQuote = { guests: [], express: [], expressTotal: 0, subtotal: 0, tax: 0, total: 0, flUsed: false, passUsed: false, notes: [] };
  if (!plan || !plan.dates.length) return empty;
  const dates = [...plan.dates].sort();
  const parkOf = (d: string) => (plan.parks[d] ?? (t.destination === 'uor' ? 'usf' : 'mk')) as ParkId;
  const notes: string[] = [];
  let flUsed = false;
  let passUsed = false;

  const guests: GuestTickets[] = t.guests.map((g) => {
    const gp = t.passes[g.id];
    const pass = gp ? passById(gp.id) : null;
    const relevant = pass && pass.dest === t.destination && (!pass.flOnly || t.flResident) ? pass : null;
    const covered: string[] = [];
    const blocked: string[] = [];
    if (relevant) {
      passUsed = true;
      for (const d of dates) {
        if (!relevant.covers.includes(parkOf(d))) continue;
        if (relevant.blocked(d)) blocked.push(d); else covered.push(d);
      }
    }
    const passLine = relevant && !gp!.owned ? { label: `${relevant.name} (buying now)`, amount: relevant.price } : null;
    const need = dates.filter((d) => !covered.includes(d));
    let lines: Line[] = [];
    if (g.age >= 3 && need.length) {
      const kid = g.age < 10;
      if (t.destination === 'uor') {
        const days = need.map((d) => ({ date: d, park: parkOf(d) as UorPark }));
        const regular = uorRegular(days, plan.hopper).map((l) => ({ ...l, amount: Math.round(l.amount * (kid ? UOR_CHILD : 1)) }));
        const fl = t.flResident ? uorFlorida(days, plan.hopper) : null;
        if (fl && sum(fl) < sum(regular)) { lines = fl; flUsed = true; } else lines = regular;
      } else {
        const regular = wdwRegular(need, plan.parks, plan.hopper, plan.waterPark);
        const reg = [{ label: regular.label, amount: Math.round(regular.amount * (kid ? CHILD_FACTOR : 1)) }];
        const flPrice = WDW_FL_PRICES[need.length];
        const flOk = t.flResident && flPrice && !need.some((d) => seasonOf(d) === 'holiday') && !plan.waterPark;
        if (flOk) {
          const fl = [{ label: `FL resident ${need.length}-day ticket${plan.hopper ? ' + Park Hopper Plus' : ''}`, amount: flPrice + (plan.hopper ? WDW_FL_HOPPER : 0) }];
          if (sum(fl) < sum(reg)) { lines = fl; flUsed = true; } else lines = reg;
        } else lines = reg;
      }
    }
    if (blocked.length) notes.push(`${g.name}'s ${relevant!.name} is blocked out on ${blocked.length} day${blocked.length > 1 ? 's' : ''}, so a ticket covers those.`);
    return { guestId: g.id, name: g.name, age: g.age, lines, covered, blocked, passLine, total: sum(lines) + (passLine?.amount ?? 0) };
  });

  // Universal Express, per guest 3+, per day. Premier hotels include Express Unlimited at Studios and Islands.
  const express: Line[] = [];
  if (t.destination === 'uor') {
    const resort = resortById(t.resortId);
    const payers = t.guests.filter((g) => g.age >= 3).length;
    for (const d of dates) {
      const kind = plan.express?.[d];
      const park = parkOf(d) as UorPark;
      if (!kind || park === 'vb') continue;
      if (hotelIncludesExpress(resort, park)) { express.push({ label: `Express Unlimited, ${d.slice(5)} (included with hotel)`, amount: 0 }); continue; }
      express.push({ label: `Express ${kind === 'unlimited' ? 'Unlimited' : 'Pass'}, ${d.slice(5)} × ${payers}`, amount: expressPrice(park, d, kind) * payers });
    }
  }
  if (t.destination === 'wdw' && dates.length > 1 && spanDays(dates) > windowFor(dates.length)) notes.push('These park days are spread out more than the ticket allows.');
  const expressTotal = sum(express);
  const subtotal = guests.reduce((n, g) => n + g.total, 0) + expressTotal;
  const tax = Math.round(subtotal * TAX * 100) / 100;
  return { guests, express, expressTotal, subtotal, tax, total: subtotal + tax, flUsed, passUsed, notes };
}
