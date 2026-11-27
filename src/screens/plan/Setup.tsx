import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrip, uid } from '../../state/store';
import { ORIGINS, originBy } from '../../data/travel';
import { seasonOf, SEASON_LABEL, MAX_DATE, addDays, fmtDate } from '../../data/seasons';
import { rise, stagger, Segmented, Stepper, Toggle, Slider, Pressable, Icon, Badge } from '../../components/ui';
import { dot } from '../../lib/fx';
import { money } from '../../lib/cost';
import { useCareer } from '../../lib/career';
import { play } from '../../audio/sound';

const AVATAR = ['#4FB3BF', '#EE7D6B', '#F6C945', '#B9A6E0', '#8FB78A', '#E889B5', '#C8642B', '#5FB7D4'];
const ageLabel = (a: number) => (a < 3 ? 'Under 3 · free tickets' : a < 10 ? 'Child (3–9)' : 'Adult (10+)');

export function Setup() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const origin = originBy(trip.homeCity);
  const season = seasonOf(trip.checkIn);
  const today = new Date().toISOString().slice(0, 10);
  const { career, has } = useCareer();
  const locked = trip.kind === 'scenario' || trip.kind === 'client';
  const installed = useStore((s) => s.settings.installedPacks);

  useEffect(() => {
    if (season === 'holiday') dot('worried', 'Holiday season! Expect the highest prices and biggest crowds of the year.');
    else if (season === 'peak') dot('curious', 'Peak season. Spring break and holiday weeks cost more.');
    else if (season === 'value') dot('excited', 'Value season! Some of the lowest prices of the year.');
    else dot('happy', 'Nice dates. Tell me who is coming!');
  }, [season]);

  const setGuest = (id: string, p: Partial<{ name: string; age: number }>) => update({ guests: trip.guests.map((g) => (g.id === id ? { ...g, ...p } : g)) });

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, alignItems: 'start' }}>
      <motion.section variants={rise} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h2 style={{ fontSize: 24 }}>The trip</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontWeight: 800, fontSize: 14 }}>Destination</span>
          <Segmented id="dest" value={trip.destination} onChange={(v) => {
            if (v === trip.destination) return;
            update({ destination: v, resortId: null, roomId: null, ticket: null });
            dot('excited', v === 'uor' ? 'Universal Orlando! Four parks, Epic Universe and Express Pass perks.' : 'Walt Disney World it is!');
          }} options={[
            { value: 'wdw', label: 'Walt Disney World', disabled: locked },
            { value: 'uor', label: 'Universal Orlando', disabled: locked || !installed.includes('uor') },
          ]} />
        </div>
        {locked && <p className="chip" style={{ alignSelf: 'flex-start', background: 'var(--warn-bg)', color: 'var(--warn-ink)' }}>Your client set the dates, party and budget</p>}
        {career && <p className="chip" style={{ alignSelf: 'flex-start', background: 'var(--sun)', color: '#2B3350' }}>Career trip: unlock more home airports in the shop</p>}
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontWeight: 800, fontSize: 14 }}>Trip name</span>
          <input value={trip.name} onChange={(e) => update({ name: e.target.value })} />
        </label>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontWeight: 800, fontSize: 14 }}>Flying from</span>
          <select disabled={locked} value={trip.homeCity} onChange={(e) => {
            const o = originBy(e.target.value);
            update({ homeCity: o.code, arriveAirport: o.sfb ? trip.arriveAirport : 'MCO', outboundId: null, returnId: null, transport: o.code === 'LOCAL' ? 'own' : trip.transport === 'own' ? null : trip.transport });
            play('tap');
          }}>
            {ORIGINS.map((o) => {
              const ok = has(`origin:${o.code}`);
              return <option key={o.code} value={o.code} disabled={!ok}>{o.code === 'LOCAL' ? o.city : `${o.city} (${o.code})`}{ok ? '' : ' (locked)'}</option>;
            })}
          </select>
        </label>
        {origin.code !== 'LOCAL' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontWeight: 800, fontSize: 14 }}>Landing at</span>
            <Segmented id="arrive" value={trip.arriveAirport} onChange={(v) => update({ arriveAirport: v, outboundId: null, returnId: null })}
              options={[{ value: 'MCO', label: 'Orlando Intl (MCO)' }, { value: 'SFB', label: 'Sanford (SFB)', disabled: !origin.sfb }]} />
            {!origin.sfb && <p className="muted" style={{ fontSize: 12 }}>Sanford is served mostly by Allegiant, which doesn't fly from {origin.city}.</p>}
          </div>
        )}
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontWeight: 800, fontSize: 14 }}>Check in</span>
            <input type="date" disabled={locked} value={trip.checkIn} min={today > '2026-12-01' ? today : '2026-12-01'} max={addDays(MAX_DATE, -trip.nights)}
              onChange={(e) => e.target.value && update({ checkIn: e.target.value, outboundId: null, returnId: null })} />
          </label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontWeight: 800, fontSize: 14 }}>Nights</span>
            <Stepper label="nights" editable disabled={locked} value={trip.nights} min={1} max={14} onChange={(n) => update({ nights: n, checkIn: trip.checkIn > addDays(MAX_DATE, -n) ? addDays(MAX_DATE, -n) : trip.checkIn })} />
          </div>
        </div>
        <motion.div key={season} initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <Badge tone={season === 'value' ? 'ok' : season === 'holiday' || season === 'peak' ? 'warn' : 'soft'}>{SEASON_LABEL[season]}</Badge>
          <span className="muted" style={{ fontSize: 13 }}>Check out {fmtDate(addDays(trip.checkIn, trip.nights), { weekday: 'short', month: 'short', day: 'numeric' })}</span>
        </motion.div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: 16, borderRadius: 20, background: 'var(--soft)' }}>
          <div><p style={{ fontWeight: 800 }}>Florida residents</p><p className="muted" style={{ fontSize: 12 }}>Unlocks FL ticket deals, room discounts and FL-only passes</p></div>
          <Toggle label="Florida residents" on={trip.flResident} onChange={(v) => update({ flResident: v })} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 16, borderRadius: 20, background: 'var(--soft)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 800 }}>Budget limit</span>
            <Toggle label="Budget limit" disabled={locked} on={trip.budget !== null} onChange={(v) => update({ budget: v ? 7000 : null })} />
          </div>
          <AnimatePresence initial={false}>
            {trip.budget !== null && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p className="display" style={{ fontSize: 28 }}>{money(trip.budget)}</p>
                <Slider label="Budget" disabled={locked} value={trip.budget} min={1000} max={30000} step={250} onChange={(v) => update({ budget: v })} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.section>

      <motion.section variants={rise} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ fontSize: 24 }}>Travel party</h2>
          <Pressable variant="soft" disabled={locked || trip.guests.length >= 10} style={{ padding: '10px 16px', fontSize: 14 }}
            onClick={() => { update({ guests: [...trip.guests, { id: uid(), name: `Guest ${trip.guests.length + 1}`, age: 30 }] }); dot('excited', 'The more the merrier!'); }}>
            <Icon name="plus" size={16} />Add guest
          </Pressable>
        </div>
        <motion.ul layout style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <AnimatePresence initial={false}>
            {trip.guests.map((g, i) => (
              <motion.li key={g.id} layout initial={{ opacity: 0, x: -30, scale: 0.9 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 40, scale: 0.8 }}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 20, background: 'var(--soft)' }}>
                <motion.div whileHover={{ scale: 1.15, rotate: 10 }} style={{ width: 42, height: 42, borderRadius: 99, background: AVATAR[i % AVATAR.length], flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800 }}>{g.name.slice(0, 1).toUpperCase()}</motion.div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <input aria-label="Guest name" value={g.name} onChange={(e) => setGuest(g.id, { name: e.target.value })} style={{ width: '100%', padding: '6px 10px', background: 'var(--card)' }} />
                  <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>{ageLabel(g.age)}</p>
                </div>
                <Stepper label="age" editable disabled={locked} value={g.age} min={0} max={99} onChange={(a) => setGuest(g.id, { age: a })} />
                <button aria-label={`Remove ${g.name}`} disabled={locked || trip.guests.length <= 1} onClick={() => { play('whoosh'); update({ guests: trip.guests.filter((x) => x.id !== g.id) }); }}
                  style={{ width: 36, height: 36, borderRadius: 99, opacity: locked || trip.guests.length <= 1 ? 0.3 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="trash" size={16} /></button>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
        <p className="muted" style={{ fontSize: 13 }}>Ages matter: Disney prices tickets for ages 10+ as adults, 3–9 as children, and under 3 is free.</p>
      </motion.section>
    </motion.div>
  );
}
