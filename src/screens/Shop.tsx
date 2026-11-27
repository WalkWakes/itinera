import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSave, useStore } from '../state/store';
import { UNLOCKS, type UnlockKind } from '../data/unlocks';
import { resortById } from '../data/resorts';
import { buyUnlock } from '../lib/progress';
import { Pressable, Badge, Counter, Icon, rise, stagger, spring, TiltCard } from '../components/ui';
import { dot, useFx } from '../lib/fx';
import { play } from '../audio/sound';

const TABS: { id: UnlockKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'resort', label: 'Resorts' }, { id: 'tickets', label: 'Tickets' },
  { id: 'origin', label: 'Airports' }, { id: 'cabin', label: 'Seats' }, { id: 'park', label: 'Parks' }, { id: 'feature', label: 'Extras' },
];

export function Shop() {
  const save = useSave();
  const saved = useStore((s) => s.activeSaveId !== null);
  const [tab, setTab] = useState<UnlockKind | 'all'>('all');
  const [hideOwned, setHideOwned] = useState(false);
  useEffect(() => { dot('happy', saved ? 'Spend Travel Points on new stuff for your Career trips.' : "You're in quick play, so unlocks won't be saved."); }, [saved]);

  const list = UNLOCKS.filter((u) => (tab === 'all' || u.kind === tab) && !(hideOwned && save.unlocks.includes(u.id)));
  const owned = save.unlocks.length;

  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <p className="eyebrow">Career</p>
          <h1 style={{ fontSize: 40, fontWeight: 700 }}>Career shop</h1>
          <p className="muted">{owned} of {UNLOCKS.length + 2} unlocked. Everything here is for Career trips at both resorts.</p>
        </div>
        <motion.div layout className="card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 22px', borderRadius: 999 }}>
          <motion.span animate={{ rotate: [0, 10, -10, 0] }} transition={{ repeat: Infinity, duration: 3 }} style={{ width: 38, height: 38, borderRadius: 99, background: 'var(--sun)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2B3350' }}><Icon name="star" size={20} /></motion.span>
          <span className="display" style={{ fontSize: 28 }}><Counter value={save.points} /></span>
          <span className="muted" style={{ fontWeight: 800 }}>Travel Points</span>
        </motion.div>
      </motion.div>

      <motion.div variants={rise} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {TABS.map((t) => (
          <button key={t.id} onMouseEnter={() => play('hover')} onClick={() => { play('tap'); setTab(t.id); }}
            style={{ position: 'relative', padding: '8px 16px', borderRadius: 999, fontSize: 14, background: 'var(--card)', color: tab === t.id ? 'var(--bg)' : 'var(--ink)' }}>
            {tab === t.id && <motion.span layoutId="shop-tab" transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'var(--ink)' }} />}
            <span style={{ position: 'relative' }}>{t.label}</span>
          </button>
        ))}
        <span style={{ flex: 1 }} />
        <button className="chip" onClick={() => { play('tap'); setHideOwned(!hideOwned); }}>{hideOwned ? 'Show owned' : 'Hide owned'}</button>
      </motion.div>

      <motion.div layout style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: 14 }}>
        <AnimatePresence mode="popLayout">
          {list.map((u) => {
            const have = save.unlocks.includes(u.id);
            const blocked = !!u.requires && !save.unlocks.includes(u.requires);
            const afford = u.cost !== null && save.points >= u.cost;
            const hue = u.kind === 'resort' ? resortById(u.id.slice(7))?.hue : u.kind === 'tickets' ? 'var(--primary)' : u.kind === 'origin' ? 'var(--sky)' : u.kind === 'cabin' ? 'var(--coral)' : 'var(--sun)';
            return (
              <motion.div key={u.id} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={spring}>
                <TiltCard max={4} style={{ width: '100%', padding: 16, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 150, opacity: have ? 0.75 : 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ width: 34, height: 34, borderRadius: 12, background: hue, flexShrink: 0 }} />
                    <p style={{ fontWeight: 800, fontSize: 15, lineHeight: 1.2 }}>{u.label.replace("Disney's ", '')}</p>
                  </div>
                  {u.blurb && <p className="muted" style={{ fontSize: 12 }}>{u.blurb}</p>}
                  <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    {have ? <Badge tone="ok">Owned</Badge> : u.cost === null ? <Badge>Milestone</Badge> : blocked ? <Badge>Unlock previous first</Badge> : (
                      <Pressable variant={afford ? 'primary' : 'soft'} disabled={!afford} sound="none" style={{ padding: '8px 14px', fontSize: 14 }}
                        onClick={(e) => { if (buyUnlock(u.id)) { useFx.getState().burst(e.clientX, e.clientY); useFx.getState().hop(); } }}>
                        {u.cost} pts
                      </Pressable>
                    )}
                  </div>
                </TiltCard>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
