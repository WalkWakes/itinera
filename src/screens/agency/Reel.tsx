import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSave, useStore, useTrips } from '../../state/store';
import { evaluate } from '../../lib/agency';
import { prestigeTier } from '../../data/agency';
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
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 14, background: e.tone === 'good' ? 'var(--ok-bg)' : e.tone === 'bad' ? 'var(--warn-bg)' : 'var(--soft)', color: e.tone === 'good' ? 'var(--ok-ink)' : e.tone === 'bad' ? 'var(--warn-ink)' : 'var(--ink)' }}>
                      <span style={{ flex: 1, fontWeight: 700, fontSize: 14 }}>{e.text}</span>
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
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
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
