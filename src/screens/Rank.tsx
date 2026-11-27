import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { useSave, useStore } from '../state/store';
import { RANKS, rankOf } from '../lib/rank';
import { BUILT_IN_PACKS } from '../data/content';
import { Counter, rise, stagger, Badge } from '../components/ui';
import { dot } from '../lib/fx';
import { play } from '../audio/sound';

// A tile map: every state is one rounded square in a grid (Itinera's own stylized map).
const TILES: [string, number, number][] = [
  ['ME', 11, 0], ['WI', 6, 1], ['VT', 10, 1], ['NH', 11, 1],
  ['WA', 1, 2], ['ID', 2, 2], ['MT', 3, 2], ['ND', 4, 2], ['MN', 5, 2], ['IL', 6, 2], ['MI', 7, 2], ['NY', 9, 2], ['MA', 10, 2],
  ['OR', 1, 3], ['NV', 2, 3], ['WY', 3, 3], ['SD', 4, 3], ['IA', 5, 3], ['IN', 6, 3], ['OH', 7, 3], ['PA', 8, 3], ['NJ', 9, 3], ['CT', 10, 3], ['RI', 11, 3],
  ['CA', 1, 4], ['UT', 2, 4], ['CO', 3, 4], ['NE', 4, 4], ['MO', 5, 4], ['KY', 6, 4], ['WV', 7, 4], ['VA', 8, 4], ['MD', 9, 4], ['DE', 10, 4],
  ['AZ', 2, 5], ['NM', 3, 5], ['KS', 4, 5], ['AR', 5, 5], ['TN', 6, 5], ['NC', 7, 5], ['SC', 8, 5], ['DC', 9, 5],
  ['OK', 4, 6], ['LA', 5, 6], ['MS', 6, 6], ['AL', 7, 6], ['GA', 8, 6],
  ['HI', 0, 7], ['AK', 1, 7], ['TX', 4, 7], ['FL', 9, 7],
];
const PACK_STATE: Record<string, string> = { wdw: 'FL', uor: 'FL', dcl: 'FL', dlr: 'CA', ush: 'CA' };

const PERKS = ['Your first client is waiting', 'New scenario chapters', 'Agency badge on your trip cards', 'Bonus Travel Points per scenario', 'Golden Dot (cosmetic)', 'VIP client scenarios', 'Legend status'];

export function Rank() {
  const save = useSave();
  const installed = useStore((s) => s.settings.installedPacks);
  const r = rankOf(save.xp);
  const [hover, setHover] = useState<string | null>(null);
  useEffect(() => { dot('excited', `You're a ${r.name}! Keep booking to climb the ranks.`); }, [r.name]);

  const live = new Set(BUILT_IN_PACKS.filter((p) => installed.includes(p.id)).map((p) => PACK_STATE[p.id]));
  const soon = new Set(BUILT_IN_PACKS.filter((p) => !installed.includes(p.id)).map((p) => PACK_STATE[p.id]));
  const S = 46;

  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <p className="eyebrow">Travel agent</p>
          <h1 style={{ fontSize: 40, fontWeight: 700 }}>Level {r.level} · {r.name}</h1>
          <p className="muted"><Counter value={save.xp} /> XP · {r.next > save.xp ? `${(r.next - save.xp).toLocaleString()} XP to the next rank` : 'Top rank!'}</p>
        </div>
        <div style={{ width: 320, height: 16, borderRadius: 99, background: 'var(--soft)', overflow: 'hidden' }}>
          <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(3, r.pct * 100)}%` }} transition={{ type: 'spring', stiffness: 60, damping: 14, delay: 0.3 }} style={{ height: '100%', background: 'var(--primary)', borderRadius: 99 }} />
        </div>
      </motion.div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <motion.section variants={rise} className="card" style={{ flex: '999 1 560px', padding: 24 }}>
          <h2 style={{ fontSize: 22, marginBottom: 4 }}>Your destination map</h2>
          <p className="muted" style={{ fontSize: 13, marginBottom: 16 }}>States light up as you add destinations. Get more from the Library.</p>
          <div style={{ position: 'relative', width: S * 12, height: S * 8, maxWidth: '100%' }}>
            {TILES.map(([st, c, row], i) => {
              const on = live.has(st), next = soon.has(st);
              return (
                <motion.div key={st} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.2 + i * 0.012, type: 'spring', stiffness: 300, damping: 18 }}
                  whileHover={{ scale: 1.15, zIndex: 2 }} onMouseEnter={() => { setHover(st); play('hover'); }} onMouseLeave={() => setHover(null)}
                  style={{ position: 'absolute', left: c * S, top: row * S, width: S - 6, height: S - 6, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 800,
                    background: on ? 'var(--primary)' : next ? 'var(--soft)' : 'var(--bg)', color: on ? 'var(--on-primary)' : 'var(--muted)',
                    boxShadow: on ? '0 4px 0 var(--primary-deep)' : next ? 'inset 0 0 0 2px var(--sun)' : 'inset 0 0 0 2px var(--line)' }}>
                  {on && <motion.span aria-hidden animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }} transition={{ repeat: Infinity, duration: 2 }} style={{ position: 'absolute', inset: 0, borderRadius: 12, background: 'var(--primary)' }} />}
                  <span style={{ position: 'relative' }}>{st}</span>
                </motion.div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, minHeight: 30 }}>
            {BUILT_IN_PACKS.filter((p) => !hover || PACK_STATE[p.id] === hover).map((p) => (
              <Badge key={p.id} tone={installed.includes(p.id) ? 'ok' : 'soft'}>{p.name}{installed.includes(p.id) ? '' : ' · soon'}</Badge>
            ))}
          </div>
        </motion.section>

        <motion.section variants={rise} className="card" style={{ flex: '1 1 300px', padding: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ fontSize: 22 }}>Ranks</h2>
          {RANKS.map((k, i) => {
            const reached = save.xp >= k.xp;
            const current = i + 1 === r.level;
            return (
              <motion.div key={k.name} initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.06 }}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, background: current ? 'var(--soft)' : 'transparent' }}>
                <span className="display" style={{ width: 36, height: 36, borderRadius: 99, display: 'flex', alignItems: 'center', justifyContent: 'center', background: reached ? 'var(--sun)' : 'var(--soft)', color: '#2B3350', fontWeight: 700 }}>{i + 1}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontWeight: 800, opacity: reached ? 1 : 0.6 }}>{k.name}</p>
                  <p className="muted" style={{ fontSize: 12 }}>{k.xp.toLocaleString()} XP · {PERKS[i]}</p>
                </div>
                {current && <Badge tone="ok">You</Badge>}
              </motion.div>
            );
          })}
        </motion.section>
      </div>
    </motion.div>
  );
}
