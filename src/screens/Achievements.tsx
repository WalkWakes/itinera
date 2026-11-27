import { useEffect } from 'react';
import { motion } from 'motion/react';
import { useSave } from '../state/store';
import { ACHIEVEMENTS } from '../data/achievements';
import { Icon, rise, stagger, TiltCard } from '../components/ui';
import { dot } from '../lib/fx';

export function Achievements() {
  const save = useSave();
  const got = ACHIEVEMENTS.filter((a) => save.achievements.includes(a.id)).length;
  useEffect(() => { dot('happy', got ? `${got} achievements so far. Nice!` : 'Book trips and finish scenarios to earn achievements.'); }, [got]);
  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <motion.div variants={rise}>
        <p className="eyebrow">{got} of {ACHIEVEMENTS.length} earned</p>
        <h1 style={{ fontSize: 40, fontWeight: 700 }}>Achievements</h1>
        <div style={{ height: 12, maxWidth: 420, borderRadius: 99, background: 'var(--soft)', marginTop: 10, overflow: 'hidden' }}>
          <motion.div initial={{ width: 0 }} animate={{ width: `${(got / ACHIEVEMENTS.length) * 100}%` }} transition={{ type: 'spring', stiffness: 60, damping: 14 }} style={{ height: '100%', background: 'var(--sun)', borderRadius: 99 }} />
        </div>
      </motion.div>
      <motion.div variants={stagger} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 }}>
        {ACHIEVEMENTS.map((a) => {
          const have = save.achievements.includes(a.id);
          const secret = a.hidden && !have;
          return (
            <motion.div key={a.id} variants={rise}>
              <TiltCard style={{ width: '100%', padding: 18, display: 'flex', flexDirection: 'column', gap: 8, minHeight: 150, opacity: have ? 1 : 0.55 }}>
                <motion.div whileHover={have ? { rotate: [0, -15, 15, 0], scale: 1.1 } : undefined}
                  style={{ width: 52, height: 52, borderRadius: 18, background: have ? 'var(--sun)' : 'var(--soft)', color: have ? '#2B3350' : 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name={secret ? 'flag' : a.icon} size={26} />
                </motion.div>
                <p style={{ fontWeight: 800 }}>{secret ? '???' : a.name}</p>
                <p className="muted" style={{ fontSize: 13 }}>{secret ? 'A secret achievement.' : a.desc}</p>
                <p style={{ fontSize: 12, fontWeight: 800, color: 'var(--primary-deep)', marginTop: 'auto' }}>+{a.xp} XP</p>
              </TiltCard>
            </motion.div>
          );
        })}
      </motion.div>
    </motion.div>
  );
}
