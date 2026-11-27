import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrip, type TicketPlan } from '../../state/store';
import { oneDayPrice, PARKS, HOPPER_1DAY, HOPPER_MULTI, WATER_PARK_OPTION, windowFor, spanDays, type ParkId, type WdwPark } from '../../data/tickets';
import { UOR_PARKS, uorOneDay, expressPrice, hotelIncludesExpress, VB_ADDON, type UorPark } from '../../data/universal';
import { parkColor, resortById } from '../../data/resorts';
import { passesFor, passById } from '../../data/passes';
import { addDays, fmtDate } from '../../data/seasons';
import { fmtTime } from '../../data/travel';
import { rise, stagger, Toggle, Pressable, PriceSource, Counter, Badge, spring, Icon, Segmented } from '../../components/ui';
import { useFirstTimeTour } from '../../components/Coach';
import { money, tripFlights } from '../../lib/cost';
import { ticketQuote } from '../../lib/tickets';
import { useCareer } from '../../lib/career';
import { maxTicketDays } from '../../data/unlocks';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

type DayKind = 'arrival' | 'full' | 'departure';

/** Florida resident toggle and annual passes for each guest. */
function Passes() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const list = passesFor(trip.destination);
  const setPass = (gid: string, v: { id: string; owned: boolean } | null) => {
    const next = { ...trip.passes };
    if (v) next[gid] = v; else delete next[gid];
    update({ passes: next });
    play(v ? 'pop' : 'tap');
  };
  return (
    <motion.section variants={rise} data-tour="ticket-passes" className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ fontSize: 20, flex: 1 }}>Discounts and annual passes</h3>
        <span style={{ fontWeight: 800, fontSize: 14 }}>Florida residents</span>
        <Toggle label="Florida residents" on={trip.flResident} onChange={(v) => { update({ flResident: v }); dot(v ? 'excited' : 'happy', v ? 'Florida resident deals unlocked! Cheaper tickets and room discounts on most dates.' : 'Regular pricing it is.'); }} />
      </div>
      <p className="muted" style={{ fontSize: 13 }}>
        Florida residents get special multi-day tickets and room discounts on most dates (not holiday weeks), and can buy Florida-only passes. Pick a pass for anyone who has one, or buy one now if it pays off for a longer trip.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
        {trip.guests.map((g) => {
          const gp = trip.passes[g.id];
          const p = gp ? passById(gp.id) : null;
          const valid = p && p.dest === trip.destination;
          return (
            <div key={g.id} style={{ padding: 12, borderRadius: 16, background: 'var(--soft)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p style={{ fontWeight: 800 }}>{g.name} <span className="muted" style={{ fontSize: 12 }}>· {g.age < 3 ? 'free under 3' : g.age < 10 ? 'child' : 'adult'}</span></p>
              <select aria-label={`Annual pass for ${g.name}`} value={valid ? gp.id : ''} disabled={g.age < 3}
                onChange={(e) => setPass(g.id, e.target.value ? { id: e.target.value, owned: gp?.owned ?? true } : null)} style={{ padding: '8px 10px', fontSize: 14 }}>
                <option value="">No annual pass</option>
                {list.map((x) => <option key={x.id} value={x.id} disabled={x.flOnly && !trip.flResident}>{x.name} · {money(x.price)}{x.flOnly && !trip.flResident ? ' (FL only)' : ''}</option>)}
              </select>
              {valid && (
                <>
                  <Segmented id={`own-${g.id}`} value={gp.owned ? 'own' : 'buy'} onChange={(v) => setPass(g.id, { id: gp.id, owned: v === 'own' })}
                    options={[{ value: 'own', label: 'Already has it' }, { value: 'buy', label: 'Buy it now' }]} />
                  <p className="muted" style={{ fontSize: 12 }}>{p!.blurb} {p!.flOnly && !trip.flResident ? 'Needs Florida residency.' : ''} <PriceSource kind={p!.source} /></p>
                </>
              )}
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}

export function Tickets() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const { career, has, unlocks } = useCareer();
  const { out, ret } = tripFlights(trip);
  const uor = trip.destination === 'uor';
  const resort = resortById(trip.resortId);
  const local = trip.homeCity === 'LOCAL';
  const days = Array.from({ length: trip.nights + 1 }, (_, i) => addDays(trip.checkIn, i));
  const kindOf = (i: number): DayKind => (i === 0 ? 'arrival' : i === days.length - 1 ? 'departure' : 'full');
  const parkList = (uor ? UOR_PARKS : PARKS) as { id: ParkId; name: string; short: string }[];
  const owned = parkList.filter((p) => has(`park:${p.id}`) && p.id !== 'vb');
  const firstPark = (owned[0]?.id ?? (uor ? 'usf' : 'mk')) as ParkId;

  const initial = (): TicketPlan => (trip.ticket && trip.ticket.dates.every((d) => parkList.some((p) => p.id === (trip.ticket!.parks[d] ?? firstPark))) ? trip.ticket : {
    dates: days.filter((_, i) => kindOf(i) === 'full' || (i === 0 && (local || (out ? out.arriveMin < 12 * 60 : false)))),
    parks: Object.fromEntries(days.map((d, i) => [d, owned[i % Math.max(1, owned.length)]?.id ?? firstPark])),
    hopper: false, waterPark: false, express: {},
  });
  const [draft, setDraft] = useState<TicketPlan>(initial);
  useFirstTimeTour('tickets');
  useEffect(() => { dot('curious', uor ? 'Universal tip: 3+ day tickets include Epic Universe. Shorter tickets need a separate Epic ticket.' : 'Turn on the days you want to spend in a park, then pick a park for each one.'); }, [uor]);

  const n = draft.dates.length;
  const sorted = [...draft.dates].sort();
  const preview = useMemo(() => ticketQuote({ ...trip, ticket: draft }), [trip, draft]);
  const span = spanDays(sorted);
  const window = windowFor(n);
  const tooSpread = !uor && n > 1 && span > window;
  const maxDays = maxTicketDays(unlocks, career);
  const tooMany = !uor && n > maxDays;
  const changed = JSON.stringify(trip.ticket) !== JSON.stringify(draft);
  const parkOf = (d: string) => (draft.parks[d] ?? firstPark) as ParkId;

  const toggleDay = (d: string) => {
    const on = draft.dates.includes(d);
    play(on ? 'tap' : 'pop');
    setDraft({ ...draft, dates: on ? draft.dates.filter((x) => x !== d) : [...draft.dates, d].sort() });
  };
  const setPark = (d: string, p: ParkId) => { play('tap'); setDraft({ ...draft, parks: { ...draft.parks, [d]: p }, dates: draft.dates.includes(d) ? draft.dates : [...draft.dates, d].sort() }); };
  const setExpress = (d: string, k: '' | 'standard' | 'unlimited') => {
    play('tap');
    const e = { ...(draft.express ?? {}) };
    if (k) e[d] = k; else delete e[d];
    setDraft({ ...draft, express: e });
  };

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
    return uor ? 'A full day. Hotel guests get Early Park Admission at select areas.' : 'A full day. Parks usually open 8 or 9 AM and close 9 to 11 PM.';
  };

  const save = (e: React.MouseEvent) => {
    const fx = useFx.getState();
    update({ ticket: draft });
    fx.fly(e.clientX, e.clientY, `+ ${money(preview.total)}`, 'var(--primary)');
    play('stamp'); fx.hop();
    dot('excited', `${n}-day plan locked in${preview.flUsed ? ' with Florida resident pricing' : ''}!`);
  };
  const remove = (e: React.MouseEvent) => {
    const old = ticketQuote(trip).total;
    update({ ticket: null });
    useFx.getState().fly(e.clientX, e.clientY, `− ${money(old)}`, 'var(--muted)');
    play('whoosh');
  };

  const hopName = uor ? 'Park-to-Park' : 'Park Hopper';
  const hopFeature = uor ? 'feature:p2p' : 'feature:hopper';

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <motion.div variants={rise}>
        <h2 style={{ fontSize: 26 }}>Plan your park days</h2>
        <p className="muted" style={{ fontSize: 14 }}>
          Your trip runs {fmtDate(days[0], { weekday: 'long', month: 'short', day: 'numeric' })} to {fmtDate(days[days.length - 1], { weekday: 'long', month: 'short', day: 'numeric' })}: {days.length} days, {trip.nights} nights. Turn on the days you want park tickets for.{uor ? ' Volcano Bay is the water park.' : ' Rest days are great for pools and Disney Springs.'}
        </p>
      </motion.div>

      <motion.div data-tour="ticket-days" variants={stagger} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 12 }}>
        {days.map((d, i) => {
          const on = draft.dates.includes(d);
          const park = parkOf(d);
          const k = kindOf(i);
          const hue = parkColor(park);
          const ex = draft.express?.[d] ?? '';
          const included = uor && hotelIncludesExpress(resort, park as UorPark);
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
                    <motion.div key="parks" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                        {parkList.map((p) => {
                          const ok = has(`park:${p.id}`);
                          const sel = park === p.id;
                          const price = uor ? uorOneDay(p.id as UorPark, d) : oneDayPrice(p.id as WdwPark, d);
                          return (
                            <motion.button key={p.id} whileTap={ok ? { scale: 0.92 } : undefined} disabled={!ok} aria-pressed={sel} onClick={() => setPark(d, p.id)}
                              title={ok ? `${p.name}: about ${money(price)} for a 1-day ticket` : `${p.name} is locked in Career`}
                              style={{ position: 'relative', padding: '7px 4px', borderRadius: 12, fontSize: 12, background: 'var(--soft)', color: sel ? '#fff' : 'var(--ink)', opacity: ok ? 1 : 0.4 }}>
                              {sel && <motion.span layoutId={`park-${d}`} transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 12, background: parkColor(p.id) }} />}
                              <span style={{ position: 'relative' }}>{p.short}{ok ? '' : ' (locked)'}</span>
                            </motion.button>
                          );
                        })}
                      </div>
                      {uor && park !== 'vb' && (
                        included ? <Badge tone="ok">Express Unlimited included with your hotel</Badge> : (
                          <div style={{ display: 'flex', gap: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: 11, fontWeight: 800 }}>Express</span>
                            {(['', 'standard', ...(park === 'epic' ? [] : ['unlimited'])] as ('' | 'standard' | 'unlimited')[]).map((kx) => (
                              <button key={kx || 'none'} disabled={!!kx && !has('feature:express')} onClick={() => setExpress(d, kx)} aria-pressed={ex === kx}
                                className="chip" style={{ fontSize: 11, padding: '4px 8px', background: ex === kx ? 'var(--ink)' : 'var(--card)', color: ex === kx ? 'var(--bg)' : 'var(--ink)', opacity: kx && !has('feature:express') ? 0.4 : 1 }}>
                                {kx === '' ? 'None' : kx === 'standard' ? `Once/ride ${money(expressPrice(park as UorPark, d, 'standard'))}` : `Unlimited ${money(expressPrice(park as UorPark, d, 'unlimited'))}`}
                              </button>
                            ))}
                          </div>
                        )
                      )}
                    </motion.div>
                  ) : (
                    <motion.p key="rest" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ fontSize: 13, fontWeight: 800, textAlign: 'center', padding: '12px 0', borderRadius: 12, background: 'var(--soft)' }}>
                      {k === 'arrival' ? 'Travel and settle in' : k === 'departure' ? 'Pack up and head home' : uor ? 'Rest day · CityWalk or the pool' : 'Rest day'}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      <Passes />

      <motion.section data-tour="ticket-summary" variants={rise} className="card" style={{ padding: 22, display: 'flex', flexWrap: 'wrap', gap: 24 }}>
        <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p className="eyebrow">Your tickets</p>
          <motion.h3 key={n} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="display" style={{ fontSize: 32 }}>{n ? `${n} park day${n > 1 ? 's' : ''}` : 'No park days yet'}</motion.h3>
          {n > 0 && (
            <p style={{ fontSize: 14 }}>
              {sorted.map((d) => `${fmtDate(d, { weekday: 'short' })} (${parkList.find((p) => p.id === parkOf(d))?.short})`).join(', ')}.{' '}
              {uor
                ? 'Universal 1- and 2-day tickets cover Universal Studios and Islands of Adventure. 3+ day tickets also cover Epic Universe. Itinera picks the cheapest mix for each guest.'
                : `Disney prices it from your first park day, ${fmtDate(sorted[0], { month: 'short', day: 'numeric' })}.${n > 1 ? ` It must be used within ${window} days.` : ''} One park per day${draft.hopper ? ', or hop any time with Park Hopper' : ''}.`}
            </p>
          )}
          {tooSpread && <Badge tone="warn">These days span {span} days, but a {n}-day ticket must be used within {window}. Move a day closer.</Badge>}
          {tooMany && <Badge tone="warn">Career: you can buy up to {maxDays}-day Disney tickets. Unlock longer ones in the shop.</Badge>}
          {preview.notes.map((x) => <Badge key={x} tone="warn">{x}</Badge>)}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
            <div><p style={{ fontWeight: 800 }}>{hopName}</p><p className="muted" style={{ fontSize: 13 }}>{uor ? 'Hop between Studios and Islands on the Hogwarts Express' : `Visit more than one park a day · +${money(n === 1 ? HOPPER_1DAY : HOPPER_MULTI(Math.max(n, 2)))} per ticket`}</p></div>
            <Toggle label={hopName} disabled={!has(hopFeature)} on={draft.hopper} onChange={(v) => setDraft({ ...draft, hopper: v })} />
          </div>
          {!uor && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <div><p style={{ fontWeight: 800 }}>Water Park and Sports</p><p className="muted" style={{ fontSize: 13 }}>Typhoon Lagoon, Blizzard Beach, mini golf · +{money(WATER_PARK_OPTION)} per ticket</p></div>
              <Toggle label="Water Park and Sports" disabled={!has('feature:waterpark')} on={draft.waterPark} onChange={(v) => setDraft({ ...draft, waterPark: v })} />
            </div>
          )}
          {uor && <p className="muted" style={{ fontSize: 12 }}>Volcano Bay days add a ${VB_ADDON} add-on to multi-day tickets, or a 1-day Volcano Bay ticket.</p>}
          {career && <p className="muted" style={{ fontSize: 12 }}>Career: {hopName}{uor ? ', Express' : ', Water Park'} and more parks unlock in the Career shop.</p>}
        </div>
        <div style={{ flex: '1 1 320px', padding: 18, borderRadius: 20, background: 'var(--soft)', display: 'flex', flexDirection: 'column', gap: 6 }}>
          {n ? (
            <>
              {preview.guests.map((g) => (
                <div key={g.guestId} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 14 }}>
                  <span>
                    <b>{g.name}</b>{' '}
                    <span className="muted">
                      {g.age < 3 ? 'free under 3' : [...(g.passLine ? [g.passLine.label] : []), ...(g.covered.length ? [`pass covers ${g.covered.length} day${g.covered.length > 1 ? 's' : ''}`] : []), ...g.lines.map((l) => l.label)].join(' + ') || 'covered'}
                    </span>
                  </span>
                  <span>{money(g.total)}</span>
                </div>
              ))}
              {preview.express.length > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}><span><b>Express</b> <span className="muted">{preview.express.length} day{preview.express.length > 1 ? 's' : ''}</span></span><span>{money(preview.expressTotal)}</span></div>}
              <div style={{ display: 'flex', justifyContent: 'space-between' }} className="muted"><span>Tax (6.5%)</span><span>{money(preview.tax, true)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderTop: '2px dashed var(--line)', paddingTop: 8, marginTop: 4 }}>
                <span style={{ fontWeight: 800 }}>Total</span><span className="display" style={{ fontSize: 30 }}><Counter value={preview.total} format={(v) => money(v)} /></span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {preview.flUsed && <Badge tone="ok">Florida resident pricing</Badge>}
                {preview.passUsed && <Badge tone="sky">Annual passes applied</Badge>}
                <PriceSource kind="est" />
              </div>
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
