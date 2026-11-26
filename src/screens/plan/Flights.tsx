import { useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { useStore, useTrip } from '../../state/store';
import { searchFlights, flightTotal, CABINS, originBy } from '../../data/travel';
import { fmtDate } from '../../data/seasons';
import { rise, stagger, Segmented, Stepper, TiltCard, Badge, PriceSource, Icon } from '../../components/ui';
import { money } from '../../lib/cost';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

export function Flights() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const origin = originBy(trip.homeCity);
  const flights = useMemo(() => searchFlights(trip.homeCity, trip.arriveAirport, trip.checkIn), [trip.homeCity, trip.arriveAirport, trip.checkIn]);
  const ages = trip.guests.map((g) => g.age);

  useEffect(() => {
    if (origin.code === 'LOCAL') dot('happy', "You're local, so no flights needed! Skip ahead.");
    else dot('curious', `Flights from ${origin.city}. Budget airlines look cheap, but watch the bag fees!`);
  }, [origin.code, origin.city]);

  if (origin.code === 'LOCAL') {
    return (
      <motion.div variants={rise} initial="hidden" animate="show" className="card" style={{ padding: 32, maxWidth: 560 }}>
        <h2 style={{ fontSize: 26 }}>No flights needed</h2>
        <p className="muted" style={{ marginTop: 8 }}>You're driving in. Pick how you'll get around in the next step.</p>
      </motion.div>
    );
  }

  const cheapest = flights[0]?.id;
  const fastest = flights.slice().sort((a, b) => a.minutes - b.minutes)[0]?.id;

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: 26 }}>{origin.city} → {trip.arriveAirport === 'MCO' ? 'Orlando (MCO)' : 'Sanford (SFB)'}</h2>
          <p className="muted" style={{ fontSize: 14 }}>Round trip, departing {fmtDate(trip.checkIn, { weekday: 'short', month: 'short', day: 'numeric' })} · {ages.filter((a) => a >= 2).length} seats</p>
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <Segmented id="cabin" value={trip.cabin} options={CABINS.map((c) => ({ value: c.id, label: c.name }))} onChange={(v) => update({ cabin: v })} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ fontWeight: 800, fontSize: 14 }}>Checked bags</span><Stepper label="bags" value={trip.bags} min={0} max={10} onChange={(b) => update({ bags: b })} /></div>
        </div>
      </motion.div>

      {flights.length === 0 && <motion.p variants={rise} className="card" style={{ padding: 24 }}>No flights on this route for these dates. Try MCO or another day.</motion.p>}

      <motion.div variants={stagger} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {flights.map((f) => {
          const q = flightTotal(f, trip.cabin, ages, trip.bags);
          const sel = trip.flightId === f.id;
          return (
            <motion.div key={f.id} variants={rise}>
              <TiltCard max={3} selected={sel} ariaLabel={`${f.airline.name} ${f.depart} flight, ${money(q.total)}`}
                onClick={(e) => {
                  update({ flightId: sel ? null : f.id });
                  if (!sel) { useFx.getState().fly(e.clientX, e.clientY, `+ ${money(q.total)}`, f.airline.color); play('stamp'); dot('excited', `${f.airline.name} it is! ${f.stops ? 'One stop, but it saves money.' : 'Nonstop, nice.'}`); useFx.getState().hop(); }
                }}
                style={{ width: '100%', padding: '18px 22px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
                <div style={{ width: 54, height: 54, borderRadius: 18, background: f.airline.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icon name="plane" size={26} /></div>
                <div style={{ flex: '1 1 160px' }}>
                  <p style={{ fontWeight: 800, fontSize: 17 }}>{f.airline.name}</p>
                  <div style={{ display: 'flex', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                    {f.id === cheapest && <Badge tone="ok">Cheapest</Badge>}
                    {f.id === fastest && <Badge tone="sky">Fastest</Badge>}
                    {f.airline.carryOn > 0 && <Badge tone="warn">Carry-on fee</Badge>}
                  </div>
                </div>
                <div style={{ flex: '1 1 220px', display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span className="display" style={{ fontSize: 20 }}>{f.depart}</span>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <span className="muted" style={{ fontSize: 12 }}>{Math.floor(f.minutes / 60)}h {f.minutes % 60}m</span>
                    <div style={{ width: '100%', height: 3, borderRadius: 3, background: 'var(--line)', position: 'relative' }}>
                      {f.stops > 0 && <span style={{ position: 'absolute', left: '50%', top: -3, width: 9, height: 9, borderRadius: 9, background: 'var(--coral)', transform: 'translateX(-50%)' }} />}
                    </div>
                    <span className="muted" style={{ fontSize: 12 }}>{f.stops ? '1 stop' : 'Nonstop'}</span>
                  </div>
                  <span className="display" style={{ fontSize: 20 }}>{f.arrive}</span>
                </div>
                <div style={{ textAlign: 'right', minWidth: 130 }}>
                  <p className="display" style={{ fontSize: 24 }}>{money(q.total)}</p>
                  <p className="muted" style={{ fontSize: 12 }}>{money(q.fare)} fares + {money(q.bagFees)} bags</p>
                  <PriceSource kind="est" />
                </div>
              </TiltCard>
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
