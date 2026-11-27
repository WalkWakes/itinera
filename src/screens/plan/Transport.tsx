import { useEffect } from 'react';
import { motion } from 'motion/react';
import { useStore, useTrip } from '../../state/store';
import { TRANSPORT } from '../../data/travel';
import { resortById } from '../../data/resorts';
import { rise, stagger, TiltCard, PriceSource, Icon } from '../../components/ui';
import { money } from '../../lib/cost';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

export function Transport() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const local = trip.homeCity === 'LOCAL';
  const resort = resortById(trip.resortId);
  const options = TRANSPORT.filter((t) => (local ? t.id === 'own' || t.id === 'rental' || t.id === 'rideshare' : t.id !== 'own'));

  useEffect(() => { dot('curious', 'Disney resort guests ride buses, boats, the monorail and the Skyliner for free. A car is optional!'); }, []);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <motion.div variants={rise}>
        <h2 style={{ fontSize: 26 }}>Getting around</h2>
        <p className="muted" style={{ fontSize: 14 }}>{local ? 'Driving in from home.' : `Getting from ${trip.arriveAirport} to your resort and back.`} {!resort && 'Parking costs update once you pick a resort.'}</p>
      </motion.div>
      <motion.div variants={stagger} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
        {options.map((t, i) => {
          const price = Math.round(t.quote({ nights: trip.nights, people: trip.guests.length, from: local ? 'LOCAL' : trip.arriveAirport, parkingPerNight: resort?.parking ?? 20 }));
          const sel = trip.transport === t.id;
          const disabled = t.id === 'shuttle' && trip.arriveAirport === 'SFB';
          return (
            <motion.div key={t.id} variants={rise}>
              <TiltCard selected={sel} ariaLabel={`${t.name}, ${money(price)}`}
                onClick={disabled ? undefined : (e) => {
                  update({ transport: sel ? null : t.id });
                  if (!sel) { useFx.getState().fly(e.clientX, e.clientY, `+ ${money(price)}`, 'var(--coral)'); play('stamp'); }
                  else { useFx.getState().fly(e.clientX, e.clientY, `− ${money(price)}`, 'var(--muted)'); play('whoosh'); }
                }}
                style={{ width: '100%', padding: 22, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 190, opacity: disabled ? 0.5 : 1 }}>
                <motion.div animate={sel ? { x: [0, 8, 0] } : {}} transition={{ repeat: sel ? Infinity : 0, duration: 1.2 }}
                  style={{ width: 50, height: 50, borderRadius: 16, background: ['var(--coral)', 'var(--sky)', 'var(--sun)', 'var(--primary)', 'var(--ink)'][i % 5], color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="car" size={26} /></motion.div>
                <p style={{ fontWeight: 800, fontSize: 18 }}>{t.name}</p>
                <p className="muted" style={{ fontSize: 14 }}>{disabled ? 'Not offered from Sanford.' : t.blurb}</p>
                <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="display" style={{ fontSize: 22 }}>{disabled ? '—' : money(price)}</span>
                  <PriceSource kind={t.source} />
                </div>
              </TiltCard>
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
