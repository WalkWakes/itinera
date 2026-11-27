import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSave, useStore, useTrips } from '../../state/store';
import { evaluate, reviewDrivers, knows, type ReelEvent } from '../../lib/agency';
import { prestigeTier, TEMPER, LENS } from '../../data/agency';
import { fmtDate, addDays } from '../../data/seasons';
import { money } from '../../lib/cost';
import { Pressable, Counter, Badge, spring, Icon } from '../../components/ui';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';
import { StarRow } from './Agency';

export function Reel() {
  const save = useSave();
  const trips = useTrips();
  const { clientId, go } = useStore();
  const c = save.agency.clients.find((x) => x.id === clientId);
  const trip = trips.find((t) => t.id === c?.tripId);
  const ev = useMemo(() => (c && trip ? evaluate(trip, c) : null), [c?.id, trip?.id]);
  const [shown, setShown] = useState(0);
  const [done, setDone] = useState(false);
  const [starsShown, setStarsShown] = useState(0);

  const total = ev?.events.length ?? 0;
  useEffect(() => { if (c) dot('curious', `Fingers crossed! Here's how the ${c.family}s' trip went.`); }, [c?.id]);
  useEffect(() => {
    if (!ev || done) return;
    if (shown >= total) { const t = setTimeout(() => setDone(true), 900); return () => clearTimeout(t); }
    const e = ev.events[shown];
    const t = setTimeout(() => {
      setShown((n) => n + 1);
      if (e) play(e.tone === 'good' ? 'coin' : e.tone === 'bad' ? 'error' : 'tap');
      if (e?.tone === 'bad') useFx.getState().setDot('worried');
      else if (e?.tone === 'good') useFx.getState().setDot('excited');
    }, shown === 0 ? 500 : 1100);
    return () => clearTimeout(t);
  }, [shown, ev, done, total]);

  useEffect(() => {
    if (!done || !c?.result) return;
    let i = 0;
    const tick = () => {
      i++;
      setStarsShown(i);
      play(i <= c.result!.stars ? 'pop' : 'tap');
      if (i < 5) setTimeout(tick, 260);
      else {
        const s = c.result!.stars;
        if (s >= 4) { useFx.getState().burst(window.innerWidth / 2, window.innerHeight / 2 - 60); play('success'); }
        dot(s >= 4 ? 'excited' : s === 3 ? 'happy' : 'worried', s >= 4 ? 'They loved it! Check that tip!' : s === 3 ? 'Not bad. Ask better questions to find out what they really want.' : "Ouch. That review stings. Let's learn from it.");
      }
    };
    setTimeout(tick, 400);
  }, [done, c?.result]);

  if (!c || !trip || !ev || !c.result) return <div style={{ padding: 40 }}><Pressable onClick={() => go('agency', -1)}>Back to the office</Pressable></div>;

  const visible = ev.events.slice(0, shown);
  const mood: Record<string, number> = Object.fromEntries(c.members.map((m) => [m.id, 60]));
  visible.forEach((e) => e.who.forEach((id) => { mood[id] = Math.max(3, Math.min(100, mood[id] + e.delta)); }));
  const finalMood = done ? ev.happiness : mood;
  const days = trip.nights + 1;
  const tier = prestigeTier(save.agency.prestige);

  return (
    <div className="scroll" style={{ height: '100%', padding: '24px 28px 120px', display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          <p className="eyebrow">Trip report</p>
          <h1 style={{ fontSize: 32 }}>How the {c.family}s' trip went</h1>
        </div>
        {!done && <Pressable variant="ghost" onClick={() => { setShown(total); setDone(true); }}>Skip to review</Pressable>}
      </div>

      <div className="card" style={{ padding: 16, display: 'grid', gridTemplateColumns: `repeat(${Math.min(c.members.length, 4)}, minmax(0, 1fr))`, gap: 12 }}>
        {c.members.map((m) => {
          const v = finalMood[m.id];
          const col = v >= 75 ? 'var(--primary)' : v >= 55 ? 'var(--sun)' : 'var(--coral)';
          return (
            <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <motion.span animate={{ y: [0, -3, 0] }} transition={{ repeat: Infinity, duration: 2 + Math.random() }} style={{ width: 34, height: 34, borderRadius: 99, background: m.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 }}>{m.name[0]}</motion.span>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800 }}><span>{m.name}</span><span><Counter value={v} /></span></div>
                <div style={{ height: 10, borderRadius: 10, background: 'var(--soft)', overflow: 'hidden', marginTop: 4 }}>
                  <motion.div animate={{ width: `${v}%`, background: col }} transition={spring} style={{ height: '100%', borderRadius: 10 }} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {Array.from({ length: days }, (_, d) => {
          const items = visible.filter((e) => e.day === d);
          if (!items.length) return null;
          return (
            <motion.section key={d} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={spring} className="card" style={{ padding: 16, display: 'flex', gap: 16 }}>
              <div style={{ width: 120, flexShrink: 0 }}>
                <p className="eyebrow">Day {d + 1}</p>
                <p className="display" style={{ fontSize: 18 }}>{fmtDate(addDays(trip.checkIn, d), { weekday: 'short', month: 'short', day: 'numeric' })}</p>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <AnimatePresence>
                  {items.map((e, i) => (
                    <motion.div key={i} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={spring}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 14, background: e.tone === 'good' ? 'var(--ok-bg)' : e.tone === 'bad' ? 'var(--warn-bg)' : 'var(--soft)', color: e.tone === 'good' ? 'var(--ok-ink)' : e.tone === 'bad' ? 'var(--warn-ink)' : 'var(--ink)', boxShadow: e.kind === 'moment' ? 'inset 0 0 0 2px var(--sun)' : undefined }}>
                      <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        <span style={{ fontWeight: 700, fontSize: 14 }}>{e.kind === 'moment' ? '★ ' : e.kind === 'clash' ? '⚡ ' : ''}{e.text}</span>
                        {e.why && <span style={{ fontSize: 12, fontWeight: 600, opacity: 0.8 }}>Why: {e.why}</span>}
                        {e.hidden && e.tone === 'bad' && <span style={{ fontSize: 11, fontWeight: 800, opacity: 0.9 }}>You never found this out on the call.</span>}
                      </span>
                      {e.delta !== 0 && <motion.span initial={{ scale: 2 }} animate={{ scale: 1 }} style={{ fontWeight: 800, fontSize: 13 }}>{e.delta > 0 ? '+' : ''}{e.delta}</motion.span>}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.section>
          );
        })}
      </div>

      <AnimatePresence>
        {done && (
          <motion.section initial={{ opacity: 0, y: 60, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={spring} className="card"
            style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center', textAlign: 'center', boxShadow: '0 0 0 4px var(--sun), 0 8px 0 4px var(--shadow)' }}>
            <p className="eyebrow">The {c.family}s left a review</p>
            <div style={{ fontSize: 46, letterSpacing: 4 }}>
              {[1, 2, 3, 4, 5].map((i) => (
                <motion.span key={i} initial={{ scale: 0, rotate: -40 }} animate={i <= starsShown ? { scale: 1, rotate: 0 } : { scale: 0 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}
                  style={{ display: 'inline-block', color: i <= c.result!.stars ? 'var(--sun)' : 'var(--line)' }}>★</motion.span>
              ))}
            </div>
            <p style={{ fontSize: 18, fontWeight: 700, maxWidth: 640 }}>"{c.result.quote}"</p>
            <p className="muted">– {c.result.quoteBy} · family happiness {c.result.avg}/100</p>
            <Drivers ev={ev} c={c} />
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
              {c.result.comingBack && <Badge tone="sun">They want to book with you again</Badge>}
              {c.result.referral && <Badge tone="sky">They're telling their friends about you</Badge>}
              {c.returning && <Badge tone="ok">Loyal client bonus +10%</Badge>}
              <Badge tone="ok">Commission {money(c.result.commission)}</Badge>
              {c.result.tip > 0 && <Badge tone="sun">Tip {money(c.result.tip)}</Badge>}
              <Badge tone={c.result.prestige >= 0 ? 'sky' : 'warn'}>{c.result.prestige >= 0 ? '+' : ''}{c.result.prestige} prestige</Badge>
              <Badge>{tier.name}</Badge>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <Pressable onClick={() => go('agency', -1)}><Icon name="home" size={18} />Back to the office</Pressable>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}

/** What decided this review: the biggest highs and lows, what you missed on the call, and who these people are. */
function Drivers({ ev, c }: { ev: NonNullable<ReturnType<typeof evaluate>>; c: NonNullable<ReturnType<typeof useSave>['agency']['clients'][number]> }) {
  const d = reviewDrivers(ev);
  const k = knows(c);
  const name = (e: ReelEvent) => e.who.length > 1 ? 'Everyone' : c.members.find((m) => m.id === e.who[0])?.name ?? '';
  const Row = ({ e, i, good }: { e: ReelEvent; i: number; good: boolean }) => (
    <motion.li initial={{ opacity: 0, x: good ? -14 : 14 }} animate={{ opacity: 1, x: 0 }} transition={{ ...spring, delay: 0.5 + i * 0.08 }}
      style={{ listStyle: 'none', padding: '8px 10px', borderRadius: 12, background: good ? 'var(--ok-bg)' : 'var(--warn-bg)', color: good ? 'var(--ok-ink)' : 'var(--warn-ink)', textAlign: 'left' }}>
      <p style={{ fontWeight: 800, fontSize: 13 }}>{e.delta > 0 ? '+' : ''}{e.delta}{e.who.length > 1 ? ' each' : ''} · {name(e)}</p>
      <p style={{ fontSize: 12, fontWeight: 600 }}>{e.why ?? e.text}</p>
    </motion.li>
  );
  const t = c.persona?.temper ?? 'normal';
  const l = c.persona?.lens ?? 'magic';
  return (
    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} transition={{ delay: 0.4 }} style={{ width: '100%', maxWidth: 760, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>
      <p className="eyebrow">What drove this review</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
        <ul style={{ margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <p style={{ fontWeight: 800, fontSize: 14, textAlign: 'left' }}>What worked</p>
          {d.best.length ? d.best.map((e, i) => <Row key={i} e={e} i={i} good />) : <p className="muted" style={{ fontSize: 13, textAlign: 'left' }}>Nothing really stood out.</p>}
        </ul>
        <ul style={{ margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <p style={{ fontWeight: 800, fontSize: 14, textAlign: 'left' }}>What hurt</p>
          {d.worst.length ? d.worst.map((e, i) => <Row key={i} e={e} i={i} good={false} />) : <p className="muted" style={{ fontSize: 13, textAlign: 'left' }}>Nothing went wrong. Flawless.</p>}
        </ul>
      </div>
      {d.blind.length > 0 && (
        <p style={{ fontSize: 13, fontWeight: 700, padding: '8px 12px', borderRadius: 12, background: 'var(--soft)', textAlign: 'left' }}>
          {d.blind.length} problem{d.blind.length > 1 ? 's' : ''} came from things you never asked about: {[...new Set(d.blind.map((e) => e.kind === 'moment' ? 'the occasion' : e.kind === 'clash' ? 'the family disagreement' : e.kind === 'budget' ? 'the budget' : name(e)))].join(', ')}. A different question on the call could have caught {d.blind.length > 1 ? 'them' : 'it'}.
        </p>
      )}
      <p className="muted" style={{ fontSize: 13, textAlign: 'left' }}>
        {k.persona ? '' : 'Something you didn\'t learn on the call: '}The {c.family}s are {TEMPER[t].label.toLowerCase()} and care most about {LENS[l].label.toLowerCase()}. {TEMPER[t].hint} {LENS[l].hint} Happiness {ev.avg}/100 · needed {ev.thresholds[0]} for 5 stars, {ev.thresholds[1]} for 4, {ev.thresholds[2]} for 3.
      </p>
    </motion.div>
  );
}
