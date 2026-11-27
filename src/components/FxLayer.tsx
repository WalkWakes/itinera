import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useSpring } from 'motion/react';
import { useFx } from '../lib/fx';
import { useStore } from '../state/store';
import { play } from '../audio/sound';
import { Dot } from './Dot';
import { Icon } from './ui';

/** Chips that fly from where you clicked into the budget bar. */
function Flyers() {
  const flyers = useFx((s) => s.flyers);
  const clear = useFx((s) => s.clearFlyer);
  return (
    <>
      {flyers.map((f) => {
        const t = document.getElementById('budget-target')?.getBoundingClientRect();
        const tx = t ? t.left + t.width * 0.7 : window.innerWidth - 200;
        const ty = t ? t.top + t.height / 2 : 40;
        return (
          <motion.div key={f.id}
            initial={{ x: f.x - 50, y: f.y - 18, scale: 0.6, opacity: 0 }}
            animate={{ x: [f.x - 50, (f.x + tx) / 2 - 50, tx - 50], y: [f.y - 18, Math.min(f.y, ty) - 140, ty - 18], scale: [0.6, 1.15, 0.5], opacity: [0, 1, 0.9] }}
            transition={{ duration: 0.85, ease: [0.3, 0.1, 0.3, 1] }}
            onAnimationComplete={() => { clear(f.id); play('coin'); document.getElementById('budget-target')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }], { duration: 300 }); }}
            style={{ position: 'fixed', left: 0, top: 0, zIndex: 80, pointerEvents: 'none', padding: '8px 14px', borderRadius: 999, background: f.color, color: '#fff', fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', boxShadow: '0 6px 18px rgba(0,0,0,.2)' }}>
            {f.label}
          </motion.div>
        );
      })}
    </>
  );
}

const CONFETTI = ['#5BA35A', '#4FB3BF', '#F6C945', '#EE7D6B', '#B9A6E0', '#F4B6C6'];
function Bursts() {
  const bursts = useFx((s) => s.bursts);
  const clear = useFx((s) => s.clearBurst);
  return (
    <>
      {bursts.map((b) => (
        <div key={b.id} style={{ position: 'fixed', left: b.x, top: b.y, zIndex: 90, pointerEvents: 'none' }}>
          {Array.from({ length: 28 }, (_, i) => {
            const a = (i / 28) * Math.PI * 2 + Math.random() * 0.3;
            const d = 90 + Math.random() * 140;
            return (
              <motion.span key={i}
                initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
                animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d + 120, rotate: Math.random() * 540, opacity: 0 }}
                transition={{ duration: 1.1 + Math.random() * 0.5, ease: [0.1, 0.8, 0.3, 1] }}
                onAnimationComplete={i === 0 ? () => clear(b.id) : undefined}
                style={{ position: 'absolute', width: i % 3 ? 10 : 8, height: i % 3 ? 6 : 8, borderRadius: i % 3 ? 2 : 99, background: CONFETTI[i % CONFETTI.length] }} />
            );
          })}
        </div>
      ))}
    </>
  );
}

/** Soft ring that trails the cursor and grows over things you can click. */
function CursorRing() {
  const x = useMotionValue(-100), y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40 }), sy = useSpring(y, { stiffness: 500, damping: 40 });
  const [hot, setHot] = useState(false);
  const [down, setDown] = useState(false);
  useEffect(() => {
    const mv = (e: MouseEvent) => {
      x.set(e.clientX); y.set(e.clientY);
      const el = e.target as HTMLElement | null;
      setHot(!!el?.closest('button, a, input, select, [role="switch"]'));
    };
    const d = () => setDown(true), u = () => setDown(false);
    window.addEventListener('mousemove', mv);
    window.addEventListener('mousedown', d);
    window.addEventListener('mouseup', u);
    return () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mousedown', d); window.removeEventListener('mouseup', u); };
  }, [x, y]);
  return (
    <motion.div aria-hidden
      animate={{ width: hot ? 46 : 22, height: hot ? 46 : 22, opacity: hot ? 0.9 : 0.5, scale: down ? 0.75 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      style={{ position: 'fixed', left: sx, top: sy, translateX: '-50%', translateY: '-50%', zIndex: 100, pointerEvents: 'none', borderRadius: 99, border: '2.5px solid var(--primary)' }} />
  );
}

/** Floating shapes behind everything that drift with the mouse. */
export function Parallax() {
  const mx = useMotionValue(0), my = useMotionValue(0);
  const x1 = useSpring(mx, { stiffness: 40, damping: 20 }), y1 = useSpring(my, { stiffness: 40, damping: 20 });
  useEffect(() => {
    const mv = (e: MouseEvent) => { mx.set((e.clientX / window.innerWidth - 0.5) * 40); my.set((e.clientY / window.innerHeight - 0.5) * 40); };
    window.addEventListener('mousemove', mv);
    return () => window.removeEventListener('mousemove', mv);
  }, [mx, my]);
  const shapes = [
    { l: '6%', t: '12%', s: 90, c: 'var(--sun)', k: 1 }, { l: '88%', t: '18%', s: 60, c: 'var(--sky)', k: -1.4 },
    { l: '78%', t: '78%', s: 120, c: 'var(--primary)', k: 0.8 }, { l: '14%', t: '82%', s: 50, c: 'var(--coral)', k: -1 },
    { l: '50%', t: '6%', s: 36, c: 'var(--coral)', k: 1.8 },
  ];
  return (
    <div aria-hidden style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {shapes.map((s, i) => (
        <motion.div key={i}
          animate={{ y: [0, -14, 0], rotate: [0, 8, 0] }}
          transition={{ duration: 6 + i, repeat: Infinity, ease: 'easeInOut' }}
          style={{ position: 'absolute', left: s.l, top: s.t, width: s.s, height: s.s, borderRadius: i % 2 ? '42% 58% 55% 45%' : 99, background: s.c, opacity: 0.12, x: useScaled(x1, s.k), y: useScaled(y1, s.k) }} />
      ))}
    </div>
  );
}
function useScaled(v: ReturnType<typeof useSpring>, k: number) {
  const out = useMotionValue(0);
  useEffect(() => v.on('change', (n) => out.set(n * k)), [v, k, out]);
  return out;
}

/** Dot in the corner, with a speech bubble. */
function DotDock() {
  const { mood, say, sayKey, dotHop } = useFx();
  const hints = useStore((s) => s.settings.hints);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!say || !hints) return;
    setShow(true);
    play('pop');
    const t = setTimeout(() => setShow(false), 6500);
    return () => clearTimeout(t);
  }, [sayKey, say, hints]);
  return (
    <div style={{ position: 'fixed', right: 22, bottom: 18, zIndex: 70, display: 'flex', alignItems: 'flex-end', gap: 10 }}>
      <AnimatePresence>
        {show && say && (
          <motion.div key={sayKey} initial={{ opacity: 0, scale: 0.6, x: 30, y: 10 }} animate={{ opacity: 1, scale: 1, x: 0, y: 0 }} exit={{ opacity: 0, scale: 0.7, x: 20 }}
            transition={{ type: 'spring', stiffness: 380, damping: 22 }}
            onClick={() => setShow(false)}
            className="card" role="status"
            style={{ maxWidth: 300, padding: '14px 18px', marginBottom: 40, borderRadius: '22px 22px 6px 22px', fontSize: 15, fontWeight: 700, transformOrigin: 'bottom right', cursor: 'pointer' }}>
            {say}
          </motion.div>
        )}
      </AnimatePresence>
      <Dot mood={mood} size={86} hopKey={dotHop} onPoke={() => setShow((v) => !v)} />
    </div>
  );
}

/** Achievement and unlock toasts that slide in from the top. */
function Toasts() {
  const toasts = useFx((s) => s.toasts);
  return (
    <div style={{ position: 'fixed', top: 18, left: '50%', transform: 'translateX(-50%)', zIndex: 95, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center', pointerEvents: 'none' }}>
      <AnimatePresence>
        {toasts.slice(0, 3).map((t) => (
          <motion.div key={t.id} layout role="status"
            initial={{ y: -80, opacity: 0, scale: 0.8 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -40, opacity: 0, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 380, damping: 24 }}
            style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 20px 12px 12px', borderRadius: 22, background: '#2B3350', color: '#FBF6E9', boxShadow: '0 6px 0 #141A30, 0 18px 40px rgba(0,0,0,.25)', minWidth: 300 }}>
            <motion.div animate={{ rotate: [0, -12, 12, 0], scale: [1, 1.2, 1] }} transition={{ duration: 0.8 }}
              style={{ width: 46, height: 46, borderRadius: 16, background: '#F6C945', color: '#2B3350', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name={t.icon} size={24} /></motion.div>
            <div><p style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.12em', color: '#F6C945' }}>{t.title === 'Unlocked!' ? 'UNLOCKED' : 'ACHIEVEMENT'}</p><p style={{ fontWeight: 800 }}>{t.title === 'Unlocked!' ? t.body : t.title}</p>{t.title !== 'Unlocked!' && <p style={{ fontSize: 13, color: '#D6D9E6' }}>{t.body}</p>}</div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function FxLayer() {
  const reduce = useStore((s) => s.settings.reduceMotion);
  return (
    <>
      <DotDock />
      <Flyers />
      <Bursts />
      <Toasts />
      {!reduce && <CursorRing />}
    </>
  );
}
