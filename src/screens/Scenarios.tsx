import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useSave, uid } from '../state/store';
import { SCENARIOS, type Scenario } from '../data/scenarios';
import { unlockById } from '../data/unlocks';
import { originBy } from '../data/travel';
import { fmtDate } from '../data/seasons';
import { money } from '../lib/cost';
import { Pressable, TiltCard, Badge, Icon, rise, stagger, spring } from '../components/ui';
import { dot } from '../lib/fx';
import { play } from '../audio/sound';

function Stars({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span aria-label={`${n} of 3 stars`} style={{ fontSize: size, letterSpacing: 2 }}>
      {[0, 1, 2].map((i) => (
        <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.08, ...spring }}
          style={{ display: 'inline-block', color: i < n ? 'var(--sun)' : 'var(--line)' }}>★</motion.span>
      ))}
    </span>
  );
}

export function Scenarios() {
  const { newTrip, go } = useStore();
  const save = useSave();
  const [open, setOpen] = useState<string | null>(null);
  const isOpen = (s: Scenario) => !s.requires || !!save.scenarioStars[s.requires];

  useEffect(() => { dot('curious', 'Pick a client. Each one has goals. Hit them all for 3 stars!'); }, []);

  const startScenario = (s: Scenario) => {
    newTrip('scenario', {
      name: s.title, scenarioId: s.id, homeCity: s.preset.homeCity, arriveAirport: s.preset.arriveAirport ?? 'MCO',
      checkIn: s.preset.checkIn, nights: s.preset.nights, budget: s.preset.budget,
      guests: s.preset.guests.map((g) => ({ ...g, id: uid() })),
    });
    play('whoosh');
    go('plan-setup', 1);
    dot('excited', `New client: ${s.client}! Their goals are pinned at the top.`);
  };

  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <motion.div variants={rise}>
        <p className="eyebrow">Your clients</p>
        <h1 style={{ fontSize: 40, fontWeight: 700 }}>Scenarios</h1>
        <p className="muted">Finish one to open the next. Stars, XP and Travel Points pay out for your best run.</p>
      </motion.div>
      <motion.div variants={stagger} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))', gap: 18 }}>
        {SCENARIOS.map((s) => {
          const unlocked = isOpen(s);
          const best = save.scenarioStars[s.id] ?? 0;
          const expanded = open === s.id;
          return (
            <motion.div key={s.id} variants={rise} layout>
              <TiltCard max={unlocked ? 5 : 0} ariaLabel={unlocked ? s.title : `${s.title}, locked`} onClick={() => { if (!unlocked) { play('error'); dot('worried', `Finish "${SCENARIOS.find((x) => x.id === s.requires)?.title}" first.`); return; } play('pop'); setOpen(expanded ? null : s.id); }}
                style={{ width: '100%', padding: 0, opacity: unlocked ? 1 : 0.6 }}>
                <div style={{ height: 76, background: unlocked ? s.hue : 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px' }}>
                  <span className="chip" style={{ background: 'var(--card)', fontSize: 12 }}>{'●'.repeat(s.difficulty)}<span style={{ opacity: 0.3 }}>{'●'.repeat(3 - s.difficulty)}</span></span>
                  {unlocked ? <span style={{ background: 'var(--card)', borderRadius: 99, padding: '2px 10px' }}><Stars n={best} /></span> : <Icon name="rank" size={26} />}
                </div>
                <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <p className="eyebrow">{s.client}</p>
                  <h2 style={{ fontSize: 22 }}>{s.title}</h2>
                  <p className="muted" style={{ fontSize: 14 }}>{unlocked ? s.blurb : 'Locked'}</p>
                  {unlocked && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                      <Badge>{s.preset.homeCity === 'LOCAL' ? 'Driving in' : `From ${originBy(s.preset.homeCity).city}`}</Badge>
                      <Badge>{fmtDate(s.preset.checkIn)} · {s.preset.nights} nights</Badge>
                      <Badge>{s.preset.guests.length} guests</Badge>
                      <Badge tone="ok">{money(s.preset.budget)}</Badge>
                    </div>
                  )}
                </div>
              </TiltCard>
              <AnimatePresence>
                {expanded && unlocked && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                    <div className="card" style={{ marginTop: 12, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <p style={{ fontWeight: 800 }}>Goals</p>
                      {s.objectives.map((o, i) => (
                        <motion.p key={o.id} initial={{ x: -16, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: i * 0.06 }} style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14 }}>
                          <span style={{ width: 22, height: 22, borderRadius: 8, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}>{i + 1}</span>{o.label}
                        </motion.p>
                      ))}
                      <p style={{ fontWeight: 800, marginTop: 6 }}>Rewards (3 stars)</p>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <Badge tone="sun">{s.rewards.xp} XP</Badge>
                        <Badge tone="sky">{s.rewards.points} Travel Points</Badge>
                        {s.rewards.unlocks.map((u) => <Badge key={u} tone="ok">Unlocks {unlockById(u)?.label ?? u}</Badge>)}
                      </div>
                      <Pressable style={{ marginTop: 6 }} onClick={() => startScenario(s)}>{best ? 'Replay' : 'Take the job'}<Icon name="next" size={18} /></Pressable>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}

export { Stars };
