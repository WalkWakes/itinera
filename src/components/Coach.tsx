import { useEffect, useLayoutEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, type ScreenId } from '../state/store';
import { Dot } from './Dot';
import { Pressable } from './ui';
import { play } from '../audio/sound';
import type { Mood } from '../lib/fx';

export interface TourStep { target?: string; text: string; mood?: Mood; }
export interface Tour { id: string; name: string; desc: string; screen: ScreenId; needsTrip?: boolean; steps: TourStep[]; }

export const TOURS: Tour[] = [
  {
    id: 'welcome', name: 'Welcome to Itinera', desc: 'A quick look around the home screen.', screen: 'home',
    steps: [
      { text: "Hi, I'm Dot! I'll show you around. You can replay any tour from the Tutorials page.", mood: 'excited' },
      { target: 'free-plan', text: 'Free Plan is for your own trips. Sandbox has everything unlocked. Career starts small and grows as you play.' },
      { target: 'scenario-card', text: 'Scenarios are jobs from clients. Hit their goals to earn stars, XP and Travel Points.' },
      { target: 'nav-shop', text: 'Spend Travel Points in the Career shop to unlock resorts, longer tickets and more.' },
      { target: 'rank-pill', text: 'Everything you do earns XP toward your Travel Agent Rank. Have fun!', mood: 'happy' },
    ],
  },
  {
    id: 'agency', name: 'Running your agency', desc: 'Clients, the calendar, reviews and upgrades.', screen: 'agency',
    steps: [
      { text: 'This is your agency! Clients call in, you plan their trips, and they review you.', mood: 'excited' },
      { target: 'agency-inbox', text: 'New clients land here. Call them before their reply window runs out, or they go elsewhere.' },
      { target: 'agency-calendar', text: 'Each click of Next day moves the calendar. Featured clients show up on set days with a star.' },
      { target: 'agency-upgrades', text: 'Spend your commission on upgrades, like partnerships that let you book fancier resorts.' },
      { text: "On a call you only get a few questions. Some wants stay hidden unless you ask the right thing. Good luck!", mood: 'curious' },
    ],
  },
  {
    id: 'planning', name: 'Planning a trip', desc: 'The budget bar, booking steps and how picks work.', screen: 'plan-setup', needsTrip: true,
    steps: [
      { text: 'This is your trip planner. Set dates and your travel party here first.', mood: 'curious' },
      { target: 'budget-target', text: 'The budget bar fills as you book. Each color is a part of the trip. Go over and I get worried!' },
      { target: 'steps', text: 'Jump to any step in any order. A check mark means that part is booked.' },
      { text: 'Click a flight, resort or ticket to add it. Click it again to remove it.', mood: 'happy' },
    ],
  },
  {
    id: 'resorts', name: 'Choosing a resort', desc: 'Use the map and compare tray.', screen: 'plan-hotel', needsTrip: true,
    steps: [
      { target: 'resort-map', text: "The map shows where each resort sits next to the parks. Hover a pin to find its card." },
      { target: 'resort-list', text: 'Cards show price, room size and how long it takes to get to each park.' },
      { target: 'resort-compare', text: 'Tap Compare on up to 3 resorts to see them side by side.', mood: 'excited' },
    ],
  },
  {
    id: 'tickets', name: 'Park days and tickets', desc: 'Pick exactly which days you go to the parks.', screen: 'plan-tickets', needsTrip: true,
    steps: [
      { target: 'ticket-days', text: 'Each card is a day of your trip. Turn park days on or off and pick a park for each.' },
      { target: 'ticket-summary', text: 'Your ticket covers the number of park days you pick. Multi-day tickets get cheaper per day!', mood: 'excited' },
    ],
  },
];

export function Coach() {
  const { tour, startTour, settings, setSettings, screen } = useStore();
  const t = TOURS.find((x) => x.id === tour);
  const [i, setI] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const step = t?.steps[i];

  useEffect(() => { setI(0); }, [tour]);

  useLayoutEffect(() => {
    if (!step?.target) { setRect(null); return; }
    const find = () => {
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      if (el) { el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); setRect(el.getBoundingClientRect()); }
      else setRect(null);
    };
    const t1 = setTimeout(find, 350);
    window.addEventListener('resize', find);
    return () => { clearTimeout(t1); window.removeEventListener('resize', find); };
  }, [step, screen]);

  if (!t || !step) return null;
  const finish = () => {
    play('success');
    setSettings({ toursSeen: [...new Set([...settings.toursSeen, t.id])] });
    startTour(null);
  };
  const next = () => { play('pop'); if (i + 1 >= t.steps.length) finish(); else setI(i + 1); };

  const pad = 10;
  const r = rect ? { x: rect.left - pad, y: rect.top - pad, w: rect.width + pad * 2, h: rect.height + pad * 2 } : null;
  const cardTop = r ? (r.y + r.h + 230 < window.innerHeight ? r.y + r.h + 16 : Math.max(16, r.y - 220)) : window.innerHeight / 2 - 110;
  const cardLeft = r ? Math.min(window.innerWidth - 440, Math.max(16, r.x)) : window.innerWidth / 2 - 210;

  return (
    <AnimatePresence>
      <motion.div key="coach" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, zIndex: 120 }}>
        <motion.div aria-hidden
          animate={r ? { left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: 24 } : { left: window.innerWidth / 2, top: window.innerHeight / 2, width: 0, height: 0, borderRadius: 999 }}
          transition={{ type: 'spring', stiffness: 220, damping: 26 }}
          style={{ position: 'absolute', boxShadow: '0 0 0 9999px rgba(20,20,30,.55)', border: r ? '3px solid var(--sun)' : 'none', pointerEvents: 'none' }} />
        <motion.div key={i} role="dialog" aria-label={t.name}
          initial={{ opacity: 0, y: 20, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1, left: cardLeft, top: cardTop }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="card" style={{ position: 'absolute', width: 420, padding: 18, display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <Dot mood={step.mood ?? 'happy'} size={64} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <p className="eyebrow">{t.name} · {i + 1} of {t.steps.length}</p>
            <p style={{ fontWeight: 700, fontSize: 15 }}>{step.text}</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <Pressable variant="ghost" style={{ padding: '9px 14px', fontSize: 14 }} onClick={finish}>Skip</Pressable>
              <Pressable style={{ padding: '9px 18px', fontSize: 14 }} onClick={next}>{i + 1 >= t.steps.length ? 'Done' : 'Next'}</Pressable>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

/** Start a tour the first time the player reaches its screen. */
export function useFirstTimeTour(id: string) {
  const { settings, startTour, tour } = useStore();
  useEffect(() => {
    if (!settings.hints || settings.toursSeen.includes(id) || tour) return;
    const t = setTimeout(() => startTour(id), 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
}
