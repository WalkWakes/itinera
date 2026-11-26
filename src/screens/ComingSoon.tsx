import { useEffect } from 'react';
import { motion } from 'motion/react';
import { useStore } from '../state/store';
import { Pressable, rise, stagger } from '../components/ui';
import { dot } from '../lib/fx';

const WHEN: Record<string, string> = {
  'Scenario mode': 'v0.2', 'Travel Agent Rank': 'v0.2', Achievements: 'v0.2', Tutorials: 'v0.2',
};

export function ComingSoon() {
  const { comingSoon, go } = useStore();
  useEffect(() => { dot('curious', `${comingSoon} is still being built. Check back after an update!`); }, [comingSoon]);
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
      <motion.div variants={rise} className="card" style={{ padding: 40, maxWidth: 520, textAlign: 'center', display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'center' }}>
        <motion.div animate={{ rotate: [0, -8, 8, 0] }} transition={{ repeat: Infinity, duration: 2.4 }} style={{ width: 80, height: 80, borderRadius: 26, background: 'var(--sun)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40 }} aria-hidden>
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#2B3350" strokeWidth="2.4" strokeLinecap="round"><path d="M14 4l6 6-9 9H5v-6z" /><path d="M12 6l6 6" /></svg>
        </motion.div>
        <p className="eyebrow">Coming in {WHEN[comingSoon] ?? 'a future update'}</p>
        <h1 style={{ fontSize: 34 }}>{comingSoon}</h1>
        <p className="muted">This part of Itinera is under construction. The launcher will tell you when an update adds it.</p>
        <Pressable onClick={() => go('home', -1)}>Back home</Pressable>
      </motion.div>
    </motion.div>
  );
}
