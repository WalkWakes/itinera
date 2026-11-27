import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrip } from '../../state/store';
import { costOf, money, roomsNeeded, tripFlights, checkOut } from '../../lib/cost';
import { resortById } from '../../data/resorts';
import { TRANSPORT, cabinFor } from '../../data/travel';
import { parkPinName } from '../../data/resorts';
import { fmtDate, seasonOf, SEASON_LABEL } from '../../data/seasons';
import { scenarioById, contextOf } from '../../data/scenarios';
import { unlockById } from '../../data/unlocks';
import { Pressable, Counter, Badge, Icon, spring } from '../../components/ui';
import { Stars } from '../Scenarios';
import { bookTrip } from '../../lib/progress';
import { submitClientTrip, clientById } from '../../lib/agency';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';
import { STEPS } from './PlanFlow';

function Line({ i, label, detail, amount, missing, onFix }: { i: number; label: string; detail: string; amount: number; missing?: boolean; onFix: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.16, type: 'spring', stiffness: 300, damping: 24 }}
      onAnimationComplete={() => play(missing ? 'tap' : 'stamp')}
      style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 0', borderBottom: '2px dashed var(--line)' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 800 }}>{label}</p>
        <p className="muted" style={{ fontSize: 13 }}>{detail}</p>
      </div>
      {missing ? (
        <button className="chip" onClick={onFix} style={{ background: 'var(--warn-bg)', color: 'var(--warn-ink)' }}>Add</button>
      ) : (
        <motion.span initial={{ scale: 2.4, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ delay: 0.35 + i * 0.16, type: 'spring', stiffness: 500, damping: 18 }}
          style={{ border: '2.5px solid var(--primary)', color: 'var(--primary-deep)', borderRadius: 10, padding: '2px 8px', fontSize: 11, fontWeight: 800, letterSpacing: '.1em', flexShrink: 0 }}>BOOKED</motion.span>
      )}
      <span className="display" style={{ fontSize: 20, minWidth: 96, textAlign: 'right' }}>{missing ? '—' : money(amount)}</span>
    </motion.div>
  );
}

export function Review() {
  const trip = useTrip()!;
  const { go, openClient } = useStore();
  const client = trip.kind === 'client' ? clientById(trip.clientId) : null;
  const saved = useStore((s) => s.activeSaveId !== null);
  const c = costOf(trip);
  const { out, ret } = tripFlights(trip);
  const resort = resortById(trip.resortId);
  const room = resort?.rooms.find((r) => r.id === trip.roomId);
  const tr = TRANSPORT.find((x) => x.id === trip.transport);
  const local = trip.homeCity === 'LOCAL';
  const over = trip.budget !== null && c.total > trip.budget;
  const sc = scenarioById(trip.scenarioId);
  const ctx = contextOf(trip);
  const btn = useRef<HTMLDivElement>(null);
  const fix = (id: string) => go(STEPS.find((s) => s.id === id)!.id, -1);

  useEffect(() => {
    if (trip.done) return;
    if (over) dot('worried', `We're ${money(c.total - (trip.budget ?? 0))} over budget. A cheaper resort or fewer park days would help.`);
    else dot('happy', 'Here is your whole trip. Looking good!');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const missing = (!local && (!out || !ret)) || !resort || !room || !trip.ticket || !tr;
  // Real budgets: a hard limit means they won't sign off on anything over it. Flexible budgets stretch about 15%.
  const overBy = client ? c.total - client.budget : 0;
  const refuse = !!client && !trip.done && overBy > (client.softBudget ? client.budget * 0.15 : 0);
  const sendToClient = () => {
    const res = submitClientTrip(trip);
    if (!res) return;
    play('whoosh');
    openClient(trip.clientId, 'agency-reel');
  };
  const finish = () => {
    const r = btn.current?.getBoundingClientRect();
    const fx = useFx.getState();
    if (r) { fx.burst(r.left + r.width / 2, r.top); setTimeout(() => fx.burst(r.left + 40, r.top - 40), 180); setTimeout(() => fx.burst(r.right - 40, r.top - 20), 340); }
    play('success'); fx.hop();
    const res = bookTrip(trip);
    if (sc && res.result) dot(res.result.stars === 3 ? 'excited' : 'happy', res.result.stars === 3 ? 'Three stars! The client is thrilled.' : `${res.result.stars} star${res.result.stars > 1 ? 's' : ''}. Replay anytime to do better!`);
    else dot('excited', saved ? `Trip booked! +${res.xp} XP.` : 'Trip booked! Start a saved game to earn XP.');
  };

  const flightDetail = (f: typeof out, label: string) => (f ? `${label}: ${f.airline.name} ${f.depart} → ${f.arrive} · ${cabinFor(f, trip.cabin)?.name ?? ''}` : `${label}: not picked`);
  const perPerson = c.total / Math.max(1, trip.guests.length);
  const ticketDays = trip.ticket ? [...trip.ticket.dates].sort().map((d) => `${fmtDate(d, { weekday: 'short' })} ${parkPinName(trip.ticket!.parks[d] ?? '')}`).join(' · ') : '';

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 20, alignItems: 'start' }}>
      <motion.section initial={{ y: 40, opacity: 0, rotate: -1 }} animate={{ y: 0, opacity: 1, rotate: 0 }} className="card" style={{ padding: '24px 28px' }}>
        <p className="eyebrow">Itinerary</p>
        <h2 style={{ fontSize: 28 }}>{trip.name}</h2>
        <p className="muted" style={{ fontSize: 14 }}>{fmtDate(trip.checkIn, { weekday: 'short', month: 'short', day: 'numeric' })} – {fmtDate(checkOut(trip), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} · {trip.guests.length} guests · {SEASON_LABEL[seasonOf(trip.checkIn)]}</p>
        <div style={{ marginTop: 10 }}>
          {!local && <Line i={0} label="Flights" detail={`${flightDetail(out, 'There')} | ${flightDetail(ret, 'Home')} · ${trip.bags} bags`} amount={c.flights} missing={!out || !ret} onFix={() => fix('plan-flights')} />}
          <Line i={1} label="Getting around" detail={tr ? tr.name : 'Not picked yet'} amount={c.transport} missing={!tr} onFix={() => fix('plan-transport')} />
          <Line i={2} label="Resort" detail={resort && room ? `${resort.name} · ${room.name}${roomsNeeded(trip.guests.length, room.sleeps) > 1 ? ` × ${roomsNeeded(trip.guests.length, room.sleeps)}` : ''} · ${trip.nights} nights` : 'Not picked yet'} amount={c.hotel} missing={!resort || !room} onFix={() => fix('plan-hotel')} />
          <Line i={3} label="Tickets" detail={trip.ticket ? `${trip.ticket.dates.length} park day${trip.ticket.dates.length > 1 ? 's' : ''}${trip.ticket.hopper ? (trip.destination === 'uor' ? ' · park-to-park' : ' · Park Hopper') : ''}${trip.ticket.waterPark ? ' + Water Park' : ''}${Object.keys(trip.ticket.express ?? {}).length ? ' · Express' : ''}${trip.flResident ? ' · FL resident' : ''} · ${ticketDays}` : 'Not picked yet'} amount={c.tickets} missing={!trip.ticket} onFix={() => fix('plan-tickets')} />
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 16 }}>
          <span style={{ fontWeight: 800, fontSize: 18 }}>Trip total</span>
          <span className="display" style={{ fontSize: 40, color: over ? 'var(--coral)' : undefined }}><Counter value={c.total} format={(n) => money(n)} /></span>
        </motion.div>
        <p className="muted" style={{ fontSize: 13, textAlign: 'right' }}>{money(perPerson)} per person · dining and Lightning Lane come in later updates</p>
      </motion.section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {sc && (
          <motion.section initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.1 }} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 22 }}>Client goals</h2>
              {trip.result && <Stars n={trip.result.stars} size={26} />}
            </div>
            {sc.objectives.map((o, i) => {
              const ok = o.check(ctx);
              return (
                <motion.div key={o.id} initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.1 }} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <motion.span animate={ok ? { scale: [0.6, 1.2, 1] } : {}} style={{ width: 26, height: 26, borderRadius: 9, background: ok ? 'var(--primary)' : 'var(--soft)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{ok && <Icon name="check" size={16} />}</motion.span>
                  <span style={{ fontWeight: 700, opacity: ok ? 1 : 0.7 }}>{o.label}</span>
                </motion.div>
              );
            })}
            <AnimatePresence>
              {trip.result && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} style={{ overflow: 'hidden', display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {trip.result.xp > 0 && <Badge tone="sun">+{trip.result.xp} XP</Badge>}
                  {trip.result.points > 0 && <Badge tone="sky">+{trip.result.points} Travel Points</Badge>}
                  {trip.result.unlocked.map((u) => <Badge key={u} tone="ok">Unlocked {unlockById(u)?.label ?? u}</Badge>)}
                  {trip.result.xp === 0 && trip.result.points === 0 && <Badge>No new rewards: beat your best stars to earn more</Badge>}
                </motion.div>
              )}
            </AnimatePresence>
          </motion.section>
        )}

        <motion.section initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: 22 }}>How it adds up</h2>
          {([['Resort', c.hotel, 'var(--sky)'], ['Tickets', c.tickets, 'var(--primary)'], ['Flights', c.flights, 'var(--sun)'], ['Getting around', c.transport, 'var(--coral)']] as const).map(([k, v, col], i) => (
            <div key={k}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 14 }}><span>{k}</span><span>{money(v)} · {c.total ? Math.round((v / c.total) * 100) : 0}%</span></div>
              <div style={{ height: 12, borderRadius: 99, background: 'var(--soft)', marginTop: 4, overflow: 'hidden' }}>
                <motion.div initial={{ width: 0 }} animate={{ width: `${c.total ? (v / c.total) * 100 : 0}%` }} transition={{ delay: 0.4 + i * 0.12, ...spring }} style={{ height: '100%', background: col, borderRadius: 99 }} />
              </div>
            </div>
          ))}
          {trip.budget !== null && <Badge tone={over ? 'warn' : 'ok'}>{over ? `${money(c.total - trip.budget)} over your ${money(trip.budget)} budget` : `${money(trip.budget - c.total)} under budget`}</Badge>}
          <div ref={btn} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
            <Pressable variant="soft" onClick={() => fix('plan-tickets')}><Icon name="back" size={18} />Back</Pressable>
            {client ? (
              <Pressable disabled={missing || trip.done || refuse} sound="none" onClick={sendToClient} style={{ flex: 1 }}>{trip.done ? 'Trip sent' : `Send to the ${client.family}s`}</Pressable>
            ) : (
              <Pressable disabled={missing} sound="none" onClick={finish} style={{ flex: 1 }}>{trip.done ? (sc ? 'Submit again' : 'Celebrate again') : sc ? 'Submit to client' : 'Book this trip'}</Pressable>
            )}
          </div>
          {missing && <p className="muted" style={{ fontSize: 13 }}>Add the missing pieces to book.</p>}
          {refuse && (
            <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} style={{ fontSize: 13, fontWeight: 700, padding: '10px 12px', borderRadius: 14, background: 'var(--warn-bg)', color: 'var(--warn-ink)' }}>
              {client!.softBudget ? `The ${client!.family}s can stretch a little, but not ${money(overBy)} over.` : `The ${client!.family}s said ${money(client!.budget)} is a hard limit.`} Trim {money(client!.softBudget ? overBy - client!.budget * 0.15 : overBy)} to send it.
            </motion.p>
          )}
          {client && !trip.done && <p className="muted" style={{ fontSize: 13 }}>Once you send it, there's no going back. The {client.family}s go on the trip and leave a review.</p>}
          {trip.done && <Pressable variant="ghost" onClick={() => (client ? openClient(client.id, 'agency-reel') : go(sc ? 'scenarios' : 'home', -1))}>{client ? 'See the trip report' : sc ? 'Back to scenarios' : 'Back home'}</Pressable>}
        </motion.section>
      </div>
    </div>
  );
}
