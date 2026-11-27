import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrip } from '../../state/store';
import { searchFlights, flightTotal, cabinFor, CABINS, originBy, type Flight } from '../../data/travel';
import { fmtDate } from '../../data/seasons';
import { rise, stagger, Segmented, Stepper, TiltCard, Badge, PriceSource, Icon } from '../../components/ui';
import { money, checkOut, tripFlights } from '../../lib/cost';
import { useCareer } from '../../lib/career';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

export function Flights() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const { has, career } = useCareer();
  const origin = originBy(trip.homeCity);
  const [leg, setLeg] = useState<'out' | 'ret'>(trip.outboundId && !trip.returnId ? 'ret' : 'out');
  const date = leg === 'out' ? trip.checkIn : checkOut(trip);
  const flights = useMemo(() => searchFlights(trip.homeCity, trip.arriveAirport, date, leg), [trip.homeCity, trip.arriveAirport, date, leg]);
  const ages = trip.guests.map((g) => g.age);
  const picked = tripFlights(trip);
  const airportName = trip.arriveAirport === 'MCO' ? 'Orlando (MCO)' : 'Sanford (SFB)';

  useEffect(() => {
    if (origin.code === 'LOCAL') dot('happy', "You're local, so no flights needed! Skip ahead.");
    else dot('curious', 'Pick a flight there and a flight home. Budget airlines look cheap, but watch the bag fees!');
  }, [origin.code]);

  if (origin.code === 'LOCAL') {
    return (
      <motion.div variants={rise} initial="hidden" animate="show" className="card" style={{ padding: 32, maxWidth: 560 }}>
        <h2 style={{ fontSize: 26 }}>No flights needed</h2>
        <p className="muted" style={{ marginTop: 8 }}>You're driving in. Pick how you'll get around in the next step.</p>
      </motion.div>
    );
  }

  const cheapest = flights.find((f) => cabinFor(f, trip.cabin))?.id;
  const fastest = flights.filter((f) => cabinFor(f, trip.cabin)).sort((a, b) => a.minutes - b.minutes)[0]?.id;
  const key = leg === 'out' ? 'outboundId' : 'returnId';
  const selectedId = trip[key];

  const pick = (f: Flight, e: React.MouseEvent) => {
    const q = flightTotal(f, trip.cabin, ages, trip.bags);
    const fx = useFx.getState();
    if (selectedId === f.id) {
      update({ [key]: null });
      fx.fly(e.clientX, e.clientY, `− ${money(q.total)}`, 'var(--muted)');
      play('whoosh');
      return;
    }
    update({ [key]: f.id });
    fx.fly(e.clientX, e.clientY, `+ ${money(q.total)}`, f.airline.color);
    play('stamp'); fx.hop();
    if (leg === 'out') { dot('excited', `${f.airline.name} there! Now pick a flight home.`); setTimeout(() => setLeg('ret'), 650); }
    else dot('excited', 'Round trip booked!');
  };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {(['out', 'ret'] as const).map((l) => {
            const f = l === 'out' ? picked.out : picked.ret;
            const on = leg === l;
            return (
              <motion.button key={l} whileHover={{ y: -3 }} whileTap={{ scale: 0.96 }} onClick={() => { play('tap'); setLeg(l); }} aria-pressed={on}
                className="card" style={{ padding: '12px 18px', textAlign: 'left', boxShadow: on ? '0 0 0 3px var(--primary), 0 6px 0 3px var(--primary-deep)' : undefined, minWidth: 230 }}>
                <p className="eyebrow">{l === 'out' ? 'Flight there' : 'Flight home'} · {fmtDate(l === 'out' ? trip.checkIn : checkOut(trip), { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                <p style={{ fontWeight: 800 }}>{l === 'out' ? `${origin.code} → ${trip.arriveAirport}` : `${trip.arriveAirport} → ${origin.code}`}</p>
                <p className="muted" style={{ fontSize: 13 }}>{f ? `${f.airline.name} · ${f.depart}` : 'Not picked yet'}</p>
              </motion.button>
            );
          })}
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <Segmented id="cabin" value={trip.cabin} onChange={(v) => update({ cabin: v })}
            options={CABINS.map((c) => ({ value: c.id, label: c.name + (has(`cabin:${c.id}`) ? '' : ' (locked)'), disabled: !has(`cabin:${c.id}`) }))} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ fontWeight: 800, fontSize: 14 }}>Checked bags</span><Stepper label="bags" editable value={trip.bags} min={0} max={12} onChange={(b) => update({ bags: b })} /></div>
        </div>
      </motion.div>
      {career && !has('cabin:comfort') && <p className="muted" style={{ fontSize: 13 }}>Extra legroom and First unlock in the Career shop.</p>}

      <AnimatePresence mode="wait">
        <motion.div key={leg + trip.cabin} initial={{ opacity: 0, x: leg === 'out' ? -30 : 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p className="muted" style={{ fontSize: 14 }}>{leg === 'out' ? `${origin.city} to ${airportName}` : `${airportName} to ${origin.city}`} · one way · {ages.filter((a) => a >= 2).length} seats{trip.cabin === 'first' ? ' · first class includes 2 bags each' : ''}</p>
          {flights.length === 0 && <p className="card" style={{ padding: 24 }}>No flights on this route for this day. Try MCO instead.</p>}
          {flights.map((f, i) => {
            const cab = cabinFor(f, trip.cabin);
            const q = flightTotal(f, trip.cabin, ages, trip.bags);
            const sel = selectedId === f.id;
            return (
              <motion.div key={f.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: cab ? 1 : 0.45, y: 0 }} transition={{ delay: i * 0.04 }}>
                <TiltCard max={3} selected={sel} ariaLabel={`${f.airline.name} ${f.depart} flight, ${money(q.total)}`}
                  onClick={cab ? (e) => pick(f, e) : undefined}
                  style={{ width: '100%', padding: '16px 22px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
                  <motion.div animate={sel ? { rotate: [0, -10, 10, 0] } : {}} style={{ width: 52, height: 52, borderRadius: 18, background: f.airline.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name="plane" size={26} /></motion.div>
                  <div style={{ flex: '1 1 160px' }}>
                    <p style={{ fontWeight: 800, fontSize: 17 }}>{f.airline.name}</p>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                      {!cab ? <Badge>No {CABINS.find((c) => c.id === trip.cabin)!.name.toLowerCase()} seats</Badge> : <Badge>{cab.name}</Badge>}
                      {f.id === cheapest && <Badge tone="ok">Cheapest</Badge>}
                      {f.id === fastest && <Badge tone="sky">Fastest</Badge>}
                      {f.airline.carryOn > 0 && <Badge tone="warn">Carry-on fee</Badge>}
                    </div>
                  </div>
                  <div style={{ flex: '1 1 220px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="display" style={{ fontSize: 19 }}>{f.depart}</span>
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                      <span className="muted" style={{ fontSize: 12 }}>{Math.floor(f.minutes / 60)}h {f.minutes % 60}m</span>
                      <div style={{ width: '100%', height: 3, borderRadius: 3, background: 'var(--line)', position: 'relative' }}>
                        {f.stops > 0 && <span style={{ position: 'absolute', left: '50%', top: -3, width: 9, height: 9, borderRadius: 9, background: 'var(--coral)', transform: 'translateX(-50%)' }} />}
                      </div>
                      <span className="muted" style={{ fontSize: 12 }}>{f.stops ? '1 stop' : 'Nonstop'}</span>
                    </div>
                    <span className="display" style={{ fontSize: 19 }}>{f.arrive}</span>
                  </div>
                  <div style={{ textAlign: 'right', minWidth: 140 }}>
                    <p className="display" style={{ fontSize: 24 }}>{cab ? money(q.total) : '—'}</p>
                    {cab && <p className="muted" style={{ fontSize: 12 }}>{money(q.fare)} fares + {money(q.bagFees)} bags</p>}
                    <PriceSource kind="est" />
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </motion.div>
  );
}
