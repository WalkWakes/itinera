import { useEffect, useRef, useState } from 'react';
import { motion, useAnimationControls, useSpring } from 'motion/react';
import type { Mood } from '../lib/fx';
import { play } from '../audio/sound';

const LOOK: Record<Mood, { body: string; edge: string; mouth: string; fill: string; eyes: 'open' | 'arc' | 'closed'; brows?: boolean; fx?: string }> = {
  happy:   { body: '#6DBA5C', edge: '#3F7F3F', mouth: 'M88 132q12 12 24 0', fill: 'none', eyes: 'open' },
  curious: { body: '#7CC4A8', edge: '#3E8A6F', mouth: 'M94 134q6 4 12 0', fill: 'none', eyes: 'open', fx: 'question' },
  excited: { body: '#F6C945', edge: '#C99E22', mouth: 'M86 128h28q-2 16-14 16t-14-16z', fill: '#2B2A26', eyes: 'arc', fx: 'sparkle' },
  worried: { body: '#9CC3D4', edge: '#4F7F94', mouth: 'M86 136q7-7 14 0t14 0', fill: 'none', eyes: 'open', brows: true, fx: 'sweat' },
  sleepy:  { body: '#A9B0E0', edge: '#5C66A8', mouth: 'M95 134a5 6 0 1 0 10 0a5 6 0 1 0-10 0', fill: '#2B2A26', eyes: 'closed', fx: 'z' },
  rainy:   { body: '#4FB3BF', edge: '#2C7A84', mouth: 'M90 134h20', fill: 'none', eyes: 'open', fx: 'umbrella' },
  hungry:  { body: '#EE7D6B', edge: '#B4513F', mouth: 'M88 130q12 8 24 0', fill: 'none', eyes: 'open', fx: 'drool' },
};

export function Dot({ mood = 'happy', size = 120, hopKey = 0, onPoke }: { mood?: Mood; size?: number; hopKey?: number; onPoke?: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const ex = useSpring(0, { stiffness: 220, damping: 18 });
  const ey = useSpring(0, { stiffness: 220, damping: 18 });
  const body = useAnimationControls();
  const [blink, setBlink] = useState(false);
  const L = LOOK[mood];

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 260) * 7;
      ex.set((dx / d) * k);
      ey.set((dy / d) * k);
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, [ex, ey]);

  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => { setBlink(true); setTimeout(() => setBlink(false), 130); loop(); }, 2200 + Math.random() * 3200);
    };
    loop();
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!hopKey) return;
    void body.start({ y: [0, -26, 0, -8, 0], scaleY: [1, 1.08, 0.9, 1.03, 1], scaleX: [1, 0.94, 1.1, 0.98, 1], transition: { duration: 0.7, ease: 'easeOut' } });
  }, [hopKey, body]);

  useEffect(() => {
    void body.start({ scale: [1, 1.15, 1], transition: { duration: 0.35 } });
  }, [mood, body]);

  const poke = () => {
    play('squish');
    void body.start({ scaleX: [1, 1.22, 0.92, 1.04, 1], scaleY: [1, 0.8, 1.1, 0.97, 1], transition: { duration: 0.5 } });
    onPoke?.();
  };

  const open = L.eyes === 'open' && !blink;
  return (
    <button ref={ref} type="button" aria-label="Dot, your planning buddy" onClick={poke} style={{ width: size, height: size, padding: 0, flexShrink: 0 }}>
      <motion.div animate={{ y: [0, -5, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }} style={{ width: '100%', height: '100%' }}>
        <motion.svg animate={body} viewBox="0 0 200 200" width="100%" height="100%" style={{ overflow: 'visible', transformOrigin: '50% 90%' }} aria-hidden="true">
          <ellipse cx="100" cy="188" rx="44" ry="7" fill="rgba(0,0,0,.12)" />
          {L.fx === 'umbrella' && (
            <g>
              <path d="M44 52q56-56 112 0z" fill="#EE7D6B" stroke="#B4513F" strokeWidth="3" />
              <path d="M100 30v20" stroke="#B4513F" strokeWidth="3" />
            </g>
          )}
          <motion.circle cx="100" cy="112" r="62" animate={{ fill: L.body, stroke: L.edge }} transition={{ duration: 0.4 }} strokeWidth="5" />
          <ellipse cx="80" cy="80" rx="16" ry="9" fill="#FFFFFF" opacity=".35" transform="rotate(-25 80 80)" />
          <motion.g style={{ x: ex, y: ey }}>
            {open && (
              <g>
                <ellipse cx="80" cy="106" rx="9" ry="12" fill="#2B2A26" /><circle cx="83" cy="101" r="3.6" fill="#fff" />
                <ellipse cx="120" cy="106" rx="9" ry="12" fill="#2B2A26" /><circle cx="123" cy="101" r="3.6" fill="#fff" />
              </g>
            )}
            {(L.eyes === 'closed' || (L.eyes === 'open' && blink)) && (
              <g fill="none" stroke="#2B2A26" strokeWidth="4.5" strokeLinecap="round"><path d="M70 106q10 8 20 0" /><path d="M110 106q10 8 20 0" /></g>
            )}
            {L.eyes === 'arc' && (
              <g fill="none" stroke="#2B2A26" strokeWidth="5" strokeLinecap="round"><path d="M70 108q10-13 20 0" /><path d="M110 108q10-13 20 0" /></g>
            )}
            {L.brows && <g stroke="#2B2A26" strokeWidth="4" strokeLinecap="round"><path d="M70 88l16-6" /><path d="M130 88l-16-6" /></g>}
          </motion.g>
          <ellipse cx="66" cy="126" rx="9" ry="5.5" fill="#F4A3A3" opacity=".85" />
          <ellipse cx="134" cy="126" rx="9" ry="5.5" fill="#F4A3A3" opacity=".85" />
          <path d={L.mouth} fill={L.fill} stroke="#2B2A26" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {L.fx === 'sweat' && <path d="M152 76q8 12 0 16q-8-4 0-16z" fill="#8FD0E8" />}
          {L.fx === 'drool' && <path d="M112 142q4 12 0 14q-4-2 0-14z" fill="#8FD0E8" />}
          {L.fx === 'sparkle' && (
            <motion.g fill="#F6C945" animate={{ rotate: [0, 12, 0], scale: [1, 1.15, 1] }} transition={{ duration: 1.2, repeat: Infinity }} style={{ transformOrigin: '100px 100px' }}>
              <path d="M30 46l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" /><path d="M170 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" /><path d="M178 132l2.5 5 5 2.5-5 2.5-2.5 5-2.5-5-5-2.5 5-2.5z" />
            </motion.g>
          )}
          {L.fx === 'z' && <g fontFamily="Fredoka" fontWeight="700" fill="#5C66A8"><text x="150" y="52" fontSize="26">Z</text><text x="172" y="30" fontSize="18">z</text></g>}
          {L.fx === 'question' && <text x="156" y="58" fontFamily="Fredoka" fontWeight="700" fontSize="34" fill="#3E8A6F">?</text>}
        </motion.svg>
      </motion.div>
    </button>
  );
}
