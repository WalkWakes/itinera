import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { useStore, useTrip } from '../../state/store';
import { costOf, findFlight, money, roomsNeeded } from '../../lib/cost';
import { resortById } from '../../data/resorts';
import { TRANSPORT, CABINS } from '../../data/travel';
import { fmtDate, addDays, seasonOf, SEASON_LABEL } from '../../data/seasons';
import { Pressable, Counter, Badge, Icon } from '../../components/ui';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';
import { STEPS } from './PlanFlow';

function Line({ i, label, detail, amount, missing, onFix }: { i: number; label: string; detail: string; amount: number; missing?: boolean; onFix: () => void }) {
  return (
    <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.18, type: 'spring', stiffness: 300, damping: 24 }}
      onAnimationComplete={() => play(missing ? 'tap' : 'stamp')}
      style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', borderBottom: '2px dashed var(--line)', position: 'relative' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontWeight: 800 }}>{label}</p>
        <p className="muted" style={{ fontSize: 13 }}>{detail}</p>
      </div>
      {missing ? (
        <button className="chip" onClick={onFix} style={{ background: 'var(--warn-bg)', color: 'var(--warn-ink)' }}>Add</button>
      ) : (
        <motion.span initial={{ scale: 2.4, rotate: -14, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ delay: 0.35 + i * 0.18, type: 'spring', stiffness: 500, damping: 18 }}
          style={{ border: '2.5px solid var(--primary)', color: 'var(--primary-deep)', borderRadius: 10, padding: '2px 8px', fontSize: 11, fontWeight: 800, letterSpacing: '.1em' }}>BOOKED</motion.span>
      )}
      <span className="display" style={{ fontSize: 20, minWidth: 100, textAlign: 'right' }}>{missing ? '—' : money(amount)}</span>
    </motion.div>
  );
}

export function Review() {
  const trip = useTrip()!;
  const { updateTrip, go, addXp } = useStore();
  const save = useStore((s) => s.saves.find((x) => x.id === s.activeSaveId));
  const c = costOf(trip);
  const f = findFlight(trip);
  const resort = resortById(trip.resortId);
  const room = resort?.rooms.find((r) => r.id === trip.roomId);
  const tr = TRANSPORT.find((x) => x.id === trip.transport);
  const local = trip.homeCity === 'LOCAL';
  const over = trip.budget !== null && c.total > trip.budget;
  const btn = useRef<HTMLDivElement>(null);
  const fix = (id: string) => go(STEPS.find((s) => s.id === id)!.id, -1);

  useEffect(() => {
    if (over) dot('worried', `We're ${money(c.total - (trip.budget ?? 0))} over budget. A cheaper resort or fewer park days would help.`);
    else dot('happy', 'Here is your whole trip. Looking good!');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const missing = (!local && !f) || !resort || !trip.ticket || !tr;
  const finish = () => {
    const r = btn.current?.getBoundingClientRect();
    const fx = useFx.getState();
    if (r) { fx.burst(r.left + r.width / 2, r.top); setTimeout(() => fx.burst(r.left + 40, r.top - 40), 180); setTimeout(() => fx.burst(r.right - 40, r.top - 20), 340); }
    play('success'); fx.hop();
    const xp = 150 + (trip.budget !== null && !over ? 100 : 0);
    if (!trip.done) addXp(xp);
    updateTrip({ done: true });
    dot('excited', save ? `Trip booked! +${xp} agent XP.` : 'Trip booked! Make a save to start earning XP.');
  };

  const perPerson = c.total / Math.max(1, trip.guests.length);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))', gap: 20, alignItems: 'start' }}>
      <motion.section initial={{ y: 40, opacity: 0, rotate: -1 }} animate={{ y: 0, opacity: 1, rotate: 0 }} className="card" style={{ padding: '24px 28px', backgroundImage: 'radial-gradient(circle at 0 0, transparent 0)', position: 'relative' }}>
        <p className="eyebrow">Itinerary</p>
        <h2 style={{ fontSize: 28 }}>{trip.name}</h2>
        <p className="muted" style={{ fontSize: 14 }}>{fmtDate(trip.checkIn, { weekday: 'short', month: 'short', day: 'numeric' })} – {fmtDate(addDays(trip.checkIn, trip.nights), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} · {trip.guests.length} guests · {SEASON_LABEL[seasonOf(trip.checkIn)]}</p>
        <div style={{ marginTop: 10 }}>
          {!local && <Line i={0} label="Flights" detail={f ? `${f.airline.name} · ${CABINS.find((x) => x.id === trip.cabin)!.name} · ${trip.bags} bags · ${trip.homeCity} ⇄ ${trip.arriveAirport}` : 'Not picked yet'} amount={c.flights} missing={!f} onFix={() => fix('plan-flights')} />}
          <Line i={1} label="Getting around" detail={tr ? tr.name : 'Not picked yet'} amount={c.transport} missing={!tr} onFix={() => fix('plan-transport')} />
          <Line i={2} label="Resort" detail={resort && room ? `${resort.name} · ${room.name}${roomsNeeded(trip.guests.length, room.sleeps) > 1 ? ` × ${roomsNeeded(trip.guests.length, room.sleeps)}` : ''} · ${trip.nights} nights` : 'Not picked yet'} amount={c.hotel} missing={!resort} onFix={() => fix('plan-hotel')} />
          <Line i={3} label="Tickets" detail={trip.ticket ? `${trip.ticket.days}-day${trip.ticket.hopper ? ' Park Hopper' : ''}${trip.ticket.waterPark ? ' + Water Park' : ''}` : 'Not picked yet'} amount={c.tickets} missing={!trip.ticket} onFix={() => fix('plan-tickets')} />
        </div>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 16 }}>
          <span style={{ fontWeight: 800, fontSize: 18 }}>Trip total</span>
          <span className="display" style={{ fontSize: 40, color: over ? 'var(--coral)' : undefined }}><Counter value={c.total} format={(n) => money(n)} /></span>
        </motion.div>
        <p className="muted" style={{ fontSize: 13, textAlign: 'right' }}>{money(perPerson)} per person · dining, Lightning Lane and souvenirs come in later updates</p>
      </motion.section>

      <motion.section initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h2 style={{ fontSize: 22 }}>How it adds up</h2>
        {([['Resort', c.hotel, 'var(--sky)'], ['Tickets', c.tickets, 'var(--primary)'], ['Flights', c.flights, 'var(--sun)'], ['Getting around', c.transport, 'var(--coral)']] as const).map(([k, v, col], i) => (
          <div key={k}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 14 }}><span>{k}</span><span>{c.total ? Math.round((v / c.total) * 100) : 0}%</span></div>
            <div style={{ height: 14, borderRadius: 99, background: 'var(--soft)', marginTop: 4, overflow: 'hidden' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${c.total ? (v / c.total) * 100 : 0}%` }} transition={{ delay: 0.4 + i * 0.12, type: 'spring', stiffness: 90, damping: 15 }} style={{ height: '100%', background: col, borderRadius: 99 }} />
            </div>
          </div>
        ))}
        {trip.budget !== null && (
          <Badge tone={over ? 'warn' : 'ok'}>{over ? `${money(c.total - trip.budget)} over your ${money(trip.budget)} budget` : `${money(trip.budget - c.total)} under budget`}</Badge>
        )}
        <div ref={btn} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
          <Pressable variant="soft" onClick={() => fix('plan-tickets')}><Icon name="back" size={18} />Back</Pressable>
          <Pressable disabled={missing} sound="none" onClick={finish} style={{ flex: 1 }}>{trip.done ? 'Celebrate again' : 'Book this trip'}</Pressable>
        </div>
        {missing && <p className="muted" style={{ fontSize: 13 }}>Add the missing pieces to book.</p>}
        {trip.done && <Pressable variant="ghost" onClick={() => go('home', -1)}>Back home</Pressable>}
      </motion.section>
    </div>
  );
}
