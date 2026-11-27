import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrip, type TicketPlan } from '../../state/store';
import { quotePlan, oneDayPrice, PARKS, HOPPER_1DAY, HOPPER_MULTI, WATER_PARK_OPTION, windowFor, spanDays, type ParkId } from '../../data/tickets';
import { PARK_PINS } from '../../data/resorts';
import { addDays, fmtDate } from '../../data/seasons';
import { fmtTime } from '../../data/travel';
import { rise, stagger, Toggle, Pressable, PriceSource, Counter, Badge, spring, Icon } from '../../components/ui';
import { useFirstTimeTour } from '../../components/Coach';
import { money, tripFlights } from '../../lib/cost';
import { useCareer } from '../../lib/career';
import { maxTicketDays } from '../../data/unlocks';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

type DayKind = 'arrival' | 'full' | 'departure';

export function Tickets() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const { career, has, unlocks } = useCareer();
  const { out, ret } = tripFlights(trip);
  const local = trip.homeCity === 'LOCAL';
  const days = Array.from({ length: trip.nights + 1 }, (_, i) => addDays(trip.checkIn, i));
  const kindOf = (i: number): DayKind => (i === 0 ? 'arrival' : i === days.length - 1 ? 'departure' : 'full');
  const firstPark = (PARKS.find((p) => has(`park:${p.id}`))?.id ?? 'mk') as ParkId;

  const initial = (): TicketPlan => trip.ticket ?? {
    dates: days.filter((_, i) => kindOf(i) === 'full' || (i === 0 && (local || (out ? out.arriveMin < 12 * 60 : false)))),
    parks: Object.fromEntries(days.map((d, i) => [d, PARKS.filter((p) => has(`park:${p.id}`))[i % Math.max(1, PARKS.filter((p) => has(`park:${p.id}`)).length)]?.id ?? 'mk'])),
    hopper: false, waterPark: false,
  };
  const [draft, setDraft] = useState<TicketPlan>(initial);
  useFirstTimeTour('tickets');
  useEffect(() => { dot('curious', 'Turn on the days you want to spend in a park, then pick a park for each one.'); }, []);

  const ages = trip.guests.map((g) => g.age);
  const n = draft.dates.length;
  const q = n ? quotePlan(draft.dates, draft.hopper, draft.waterPark, ages) : null;
  const span = spanDays([...draft.dates].sort());
  const window = windowFor(n);
  const tooSpread = n > 1 && span > window;
  const maxDays = maxTicketDays(unlocks, career);
  const tooMany = n > maxDays;
  const sorted = [...draft.dates].sort();
  const changed = JSON.stringify(trip.ticket) !== JSON.stringify(draft);

  const toggleDay = (d: string) => {
    const on = draft.dates.includes(d);
    play(on ? 'tap' : 'pop');
    setDraft({ ...draft, dates: on ? draft.dates.filter((x) => x !== d) : [...draft.dates, d].sort() });
  };
  const setPark = (d: string, p: ParkId) => { play('tap'); setDraft({ ...draft, parks: { ...draft.parks, [d]: p }, dates: draft.dates.includes(d) ? draft.dates : [...draft.dates, d].sort() }); };

  const note = (i: number) => {
    const k = kindOf(i);
    if (k === 'arrival') {
      if (local) return 'Driving in. Rooms are ready around 3 PM, but you can hit a park first.';
      if (!out) return 'Pick your flight there to see how much of today you get.';
      const hrs = Math.max(0, Math.round((23 * 60 - (out.arriveMin + 120)) / 60));
      return `You land at ${out.arrive}. After bags and the ride over, that's about ${hrs} hours of park time.`;
    }
    if (k === 'departure') {
      if (local) return 'Check out by 11 AM. You can still spend the day in a park before driving home.';
      if (!ret) return 'Pick your flight home to see how much of today you get.';
      const leave = ret.departMin - 180;
      return leave > 9 * 60 + 60 ? `Your flight leaves at ${ret.depart}, so leave the park by ${fmtTime(leave)}.` : `Your flight leaves at ${ret.depart}. Not much park time today.`;
    }
    return 'A full day. Parks usually open 8 or 9 AM and close 9 to 11 PM.';
  };

  const save = (e: React.MouseEvent) => {
    const fx = useFx.getState();
    if (!q) return;
    update({ ticket: draft });
    fx.fly(e.clientX, e.clientY, `+ ${money(q.total)}`, 'var(--primary)');
    play('stamp'); fx.hop();
    dot('excited', `${n}-day tickets${draft.hopper ? ' with Park Hopper' : ''}! The parks are yours.`);
  };
  const remove = (e: React.MouseEvent) => {
    const fx = useFx.getState();
    const old = trip.ticket ? quotePlan(trip.ticket.dates, trip.ticket.hopper, trip.ticket.waterPark, ages).total : 0;
    update({ ticket: null });
    fx.fly(e.clientX, e.clientY, `− ${money(old)}`, 'var(--muted)');
    play('whoosh');
  };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <motion.div variants={rise}>
        <h2 style={{ fontSize: 26 }}>Plan your park days</h2>
        <p className="muted" style={{ fontSize: 14 }}>
          Your trip runs {fmtDate(days[0], { weekday: 'long', month: 'short', day: 'numeric' })} to {fmtDate(days[days.length - 1], { weekday: 'long', month: 'short', day: 'numeric' })}: {days.length} days, {trip.nights} nights. Turn on the days you want park tickets for. Rest days are great for pools and Disney Springs.
        </p>
      </motion.div>

      <motion.div data-tour="ticket-days" variants={stagger} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
        {days.map((d, i) => {
          const on = draft.dates.includes(d);
          const park = draft.parks[d] ?? firstPark;
          const k = kindOf(i);
          const hue = PARK_PINS[park].color;
          return (
            <motion.div key={d} variants={rise} layout animate={{ y: on ? -2 : 0 }}
              className="card" style={{ padding: 0, overflow: 'hidden', opacity: on ? 1 : 0.85, boxShadow: on ? `0 0 0 3px ${hue}, 0 6px 0 3px var(--shadow)` : undefined }}>
              <motion.div animate={{ background: on ? hue : 'var(--soft)' }} style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: on ? '#fff' : 'var(--ink)' }}>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.1em', opacity: 0.9 }}>DAY {i + 1} · {k === 'arrival' ? 'ARRIVAL' : k === 'departure' ? 'DEPARTURE' : 'FULL DAY'}</p>
                  <p className="display" style={{ fontSize: 18 }}>{fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                </div>
                <Toggle label={`Park day on ${fmtDate(d)}`} on={on} onChange={() => toggleDay(d)} />
              </motion.div>
              <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
                <p className="muted" style={{ fontSize: 12, minHeight: 32 }}>{note(i)}</p>
                <AnimatePresence initial={false} mode="wait">
                  {on ? (
                    <motion.div key="parks" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                      {PARKS.map((p) => {
                        const ok = has(`park:${p.id}`);
                        const sel = park === p.id;
                        return (
                          <motion.button key={p.id} whileTap={ok ? { scale: 0.92 } : undefined} disabled={!ok} aria-pressed={sel} onClick={() => setPark(d, p.id)}
                            title={ok ? `${p.name}: ${money(oneDayPrice(p.id, d))} for a 1-day ticket` : `${p.name} is locked in Career`}
                            style={{ position: 'relative', padding: '7px 4px', borderRadius: 12, fontSize: 12, background: 'var(--soft)', color: sel ? '#fff' : 'var(--ink)', opacity: ok ? 1 : 0.4 }}>
                            {sel && <motion.span layoutId={`park-${d}`} transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 12, background: PARK_PINS[p.id].color }} />}
                            <span style={{ position: 'relative' }}>{p.short}{ok ? '' : ' (locked)'}</span>
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  ) : (
                    <motion.p key="rest" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ fontSize: 13, fontWeight: 800, textAlign: 'center', padding: '12px 0', borderRadius: 12, background: 'var(--soft)' }}>
                      {k === 'arrival' ? 'Travel and settle in' : k === 'departure' ? 'Pack up and head home' : 'Rest day'}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <motion.section data-tour="ticket-summary" variants={rise} className="card" style={{ padding: 22, display: 'flex', flexWrap: 'wrap', gap: 24 }}>
        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p className="eyebrow">Your ticket</p>
          <motion.h3 key={n} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="display" style={{ fontSize: 34 }}>{n ? `${n}-day ticket` : 'No park days yet'}</motion.h3>
          {n > 0 && (
            <p style={{ fontSize: 14 }}>
              Covers {n} park day{n > 1 ? 's' : ''}: {sorted.map((d) => `${fmtDate(d, { weekday: 'short' })} (${PARKS.find((p) => p.id === (draft.parks[d] ?? firstPark))!.short})`).join(', ')}.
              {' '}Disney prices it from your first park day, {fmtDate(sorted[0], { month: 'short', day: 'numeric' })}.
              {n > 1 && ` It must be used within ${window} days, by ${fmtDate(addDays(sorted[0], window - 1), { month: 'short', day: 'numeric' })}.`}
              {' '}One park per day{draft.hopper ? ', or hop between parks any time with Park Hopper' : ''}.
            </p>
          )}
          {tooSpread && <Badge tone="warn">These days span {span} days, but a {n}-day ticket must be used within {window}. Move a day closer.</Badge>}
          {tooMany && <Badge tone="warn">Career: you can buy up to {maxDays}-day tickets. Unlock longer ones in the shop.</Badge>}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div><p style={{ fontWeight: 800 }}>Park Hopper</p><p className="muted" style={{ fontSize: 13 }}>Visit more than one park a day · +{money(n === 1 ? HOPPER_1DAY : HOPPER_MULTI(Math.max(n, 2)))} per ticket</p></div>
            <Toggle label="Park Hopper" disabled={!has('feature:hopper')} on={draft.hopper} onChange={(v) => setDraft({ ...draft, hopper: v })} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div><p style={{ fontWeight: 800 }}>Water Park and Sports</p><p className="muted" style={{ fontSize: 13 }}>Typhoon Lagoon, Blizzard Beach, mini golf · +{money(WATER_PARK_OPTION)} per ticket</p></div>
            <Toggle label="Water Park and Sports" disabled={!has('feature:waterpark')} on={draft.waterPark} onChange={(v) => setDraft({ ...draft, waterPark: v })} />
          </div>
          {career && (!has('feature:hopper') || !has('feature:waterpark')) && <p className="muted" style={{ fontSize: 12 }}>Park Hopper and Water Park unlock from Scenario milestones.</p>}
        </div>
        <div style={{ flex: '1 1 280px', padding: 18, borderRadius: 20, background: 'var(--soft)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {q ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{q.adults} adult × {money(q.perAdult)}</span><span>{money(q.perAdult * q.adults)}</span></div>
              {q.children > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{q.children} child (3–9) × {money(q.perChild)}</span><span>{money(q.perChild * q.children)}</span></div>}
              {q.infants > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>{q.infants} under 3</span><span>Free</span></div>}
              <div style={{ display: 'flex', justifyContent: 'space-between' }} className="muted"><span>Tax (6.5%)</span><span>{money(q.tax, true)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '2px dashed var(--line)', paddingTop: 8, marginTop: 4 }}>
                <span style={{ fontWeight: 800 }}>Total</span><span className="display" style={{ fontSize: 30 }}><Counter value={q.total} format={(v) => money(v)} /></span>
              </div>
              <p className="muted" style={{ fontSize: 12 }}>About {money(q.perDay)} per adult per day · <PriceSource kind="est" /></p>
            </>
          ) : <p className="muted">Turn on at least one park day.</p>}
          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <Pressable style={{ flex: 1 }} disabled={!n || tooSpread || tooMany || (!!trip.ticket && !changed)} onClick={save}>
              {trip.ticket ? (changed ? 'Update tickets' : 'Tickets added') : 'Add tickets to trip'}
            </Pressable>
            {trip.ticket && <Pressable variant="ghost" onClick={remove}><Icon name="trash" size={16} />Remove</Pressable>}
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}
