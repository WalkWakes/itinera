import { motion } from 'motion/react';
import { useStore } from '../state/store';
import { TOURS } from '../components/Coach';
import { Pressable, Badge, Icon, rise, stagger, TiltCard } from '../components/ui';

export function Tutorials() {
  const { settings, startTour, go, newTrip, currentTripId } = useStore();
  const run = (id: string) => {
    const t = TOURS.find((x) => x.id === id)!;
    if (t.needsTrip && !currentTripId) newTrip('sandbox', { name: 'Tutorial trip' });
    go(t.screen, 1);
    setTimeout(() => startTour(id), 700);
  };
  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <motion.div variants={rise}>
        <p className="eyebrow">Learn with Dot</p>
        <h1 style={{ fontSize: 40, fontWeight: 700 }}>Tutorials</h1>
        <p className="muted">Tours play automatically the first time. Replay any of them here.</p>
      </motion.div>
      <motion.div variants={stagger} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {TOURS.map((t, i) => (
          <motion.div key={t.id} variants={rise}>
            <TiltCard style={{ width: '100%', padding: 20, display: 'flex', flexDirection: 'column', gap: 10, minHeight: 180 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="display" style={{ width: 40, height: 40, borderRadius: 14, background: ['var(--primary)', 'var(--sky)', 'var(--coral)', 'var(--sun)'][i % 4], color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>{i + 1}</span>
                {settings.toursSeen.includes(t.id) && <Badge tone="ok">Seen</Badge>}
              </div>
              <h2 style={{ fontSize: 20 }}>{t.name}</h2>
              <p className="muted" style={{ fontSize: 14 }}>{t.desc} · {t.steps.length} steps</p>
              <Pressable style={{ marginTop: 'auto' }} onClick={() => run(t.id)}><Icon name="next" size={18} />Play</Pressable>
            </TiltCard>
          </motion.div>
        ))}
      </motion.div>
    </motion.div>
  );
}
