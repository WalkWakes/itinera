import { useEffect } from 'react';
import { motion } from 'motion/react';
import { useStore, useTrip } from '../../state/store';
import { quoteTickets, oneDayPrice, PARKS, HOPPER_1DAY, HOPPER_MULTI, WATER_PARK_OPTION } from '../../data/tickets';
import { addDays, fmtDate } from '../../data/seasons';
import { rise, stagger, Toggle, Slider, Pressable, PriceSource, Counter, Badge } from '../../components/ui';
import { money } from '../../lib/cost';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

export function Tickets() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const maxDays = Math.min(10, trip.nights + 1);
  const t = trip.ticket ?? { days: Math.min(4, maxDays), hopper: false, waterPark: false };
  const draft = { ...t, days: Math.min(t.days, maxDays) };
  const ages = trip.guests.map((g) => g.age);
  const q = quoteTickets(trip.checkIn, draft.days, draft.hopper, draft.waterPark, ages);
  const days = Array.from({ length: maxDays }, (_, i) => addDays(trip.checkIn, i));
  const all = days.flatMap((d) => PARKS.map((p) => oneDayPrice(p.id, d)));
  const lo = Math.min(...all), hi = Math.max(...all);
  const set = (p: Partial<typeof draft>) => update({ ticket: { ...draft, ...p } });

  useEffect(() => { dot('curious', 'Tip: multi-day tickets get cheaper per day the longer you go.'); }, []);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 20, alignItems: 'start' }}>
      <motion.section variants={rise} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h2 style={{ fontSize: 24 }}>Theme park tickets</h2>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}><span>Park days</span><span className="display" style={{ fontSize: 22 }}>{draft.days}</span></div>
          <Slider label="Park days" value={draft.days} min={1} max={maxDays} onChange={(v) => set({ days: v })} />
          <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>Use within {draft.days <= 3 ? draft.days + 2 : draft.days + 3} days of your first park day.</p>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><p style={{ fontWeight: 800 }}>Park Hopper</p><p className="muted" style={{ fontSize: 13 }}>Visit more than one park a day · +{money(draft.days === 1 ? HOPPER_1DAY : HOPPER_MULTI(draft.days))}</p></div>
          <Toggle label="Park Hopper" on={draft.hopper} onChange={(v) => set({ hopper: v })} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><p style={{ fontWeight: 800 }}>Water Park and Sports</p><p className="muted" style={{ fontSize: 13 }}>Typhoon Lagoon, Blizzard Beach, mini golf · +{money(WATER_PARK_OPTION)}</p></div>
          <Toggle label="Water Park and Sports" on={draft.waterPark} onChange={(v) => set({ waterPark: v })} />
        </div>
        <div style={{ padding: 18, borderRadius: 20, background: 'var(--soft)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{q.adults} adult × {money(q.perAdult)}</span><span>{money(q.perAdult * q.adults)}</span></div>
          {q.children > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{q.children} child × {money(q.perChild)}</span><span>{money(q.perChild * q.children)}</span></div>}
          {q.infants > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{q.infants} under 3</span><span>Free</span></div>}
          <div style={{ display: 'flex', justifyContent: 'space-between' }} className="muted"><span>Tax (6.5%)</span><span>{money(q.tax, true)}</span></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '2px dashed var(--line)', paddingTop: 8, marginTop: 4 }}>
            <span style={{ fontWeight: 800 }}>Total</span><span className="display" style={{ fontSize: 28 }}><Counter value={q.total} format={(n) => money(n)} /></span>
          </div>
          <p className="muted" style={{ fontSize: 12 }}>About {money(q.perDay)} per adult per day · <PriceSource kind="est" /></p>
        </div>
        <Pressable onClick={(e) => {
          update({ ticket: draft });
          useFx.getState().fly(e.clientX, e.clientY, `+ ${money(q.total)}`, 'var(--primary)');
          play('stamp'); useFx.getState().hop();
          dot('excited', `${draft.days}-day tickets${draft.hopper ? ' with Park Hopper' : ''}! The parks are yours.`);
        }}>{trip.ticket ? 'Update tickets' : 'Add tickets to trip'}</Pressable>
      </motion.section>

      <motion.section variants={rise} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h2 style={{ fontSize: 22 }}>1-day prices on your dates</h2>
        <p className="muted" style={{ fontSize: 13 }}>Disney prices each park by date. Darker means pricier. Based on Disney's 2027 calendar, which runs $119 to $229.</p>
        <div style={{ display: 'grid', gridTemplateColumns: `90px repeat(${PARKS.length}, minmax(0,1fr))`, gap: 6, alignItems: 'center' }}>
          <span />
          {PARKS.map((p) => <span key={p.id} style={{ fontSize: 12, fontWeight: 800, textAlign: 'center' }}>{p.short}</span>)}
          {days.map((d, i) => (
            <motion.div key={d} style={{ display: 'contents' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}>
              <span style={{ fontSize: 13, fontWeight: 800, opacity: i < draft.days ? 1 : 0.4 }}>{fmtDate(d, { weekday: 'short', month: 'numeric', day: 'numeric' })}</span>
              {PARKS.map((p) => {
                const v = oneDayPrice(p.id, d);
                const k = hi === lo ? 0.5 : (v - lo) / (hi - lo);
                return (
                  <motion.span key={p.id} whileHover={{ scale: 1.12 }} title={`${p.name}: ${money(v)}`}
                    style={{ textAlign: 'center', padding: '8px 0', borderRadius: 10, fontSize: 13, fontWeight: 800, background: `color-mix(in srgb, var(--primary) ${20 + k * 70}%, var(--card))`, color: k > 0.5 ? 'var(--on-primary)' : 'var(--ink)', opacity: i < draft.days ? 1 : 0.35 }}>
                    ${v}
                  </motion.span>
                );
              })}
            </motion.div>
          ))}
        </div>
        {trip.ticket && <Badge tone="ok">Tickets added to your trip</Badge>}
      </motion.section>
    </motion.div>
  );
}
