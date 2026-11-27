import { useEffect } from 'react';
import { AnimatePresence, LayoutGroup, motion, MotionConfig, type Variants } from 'motion/react';
import { useStore, useSave, useTrip, type ScreenId } from './state/store';
import { applyTheme } from './theme/themes';
import { setAmbient, setMusicVolume, setSfxVolume, unlockAudio, play } from './audio/sound';
import { FxLayer, Parallax } from './components/FxLayer';
import { Coach } from './components/Coach';
import { DebugPanel } from './components/DebugPanel';
import { Icon, spring, Counter } from './components/ui';
import { Title } from './screens/Title';
import { Home } from './screens/Home';
import { Settings } from './screens/Settings';
import { ComingSoon } from './screens/ComingSoon';
import { Library } from './screens/Library';
import { Rank } from './screens/Rank';
import { Achievements } from './screens/Achievements';
import { Tutorials } from './screens/Tutorials';
import { Shop } from './screens/Shop';
import { Scenarios } from './screens/Scenarios';
import { Agency } from './screens/agency/Agency';
import { Chat } from './screens/agency/Chat';
import { Reel } from './screens/agency/Reel';
import { PlanFlow } from './screens/plan/PlanFlow';
import { setFullscreen } from './lib/fullscreen';

const NAV: { id: ScreenId; label: string; icon: string; tour?: string }[] = [
  { id: 'home', label: 'Home', icon: 'home', tour: 'nav-home' },
  { id: 'agency', label: 'My agency', icon: 'users', tour: 'nav-agency' },
  { id: 'shop', label: 'Career shop', icon: 'sparkle', tour: 'nav-shop' },
  { id: 'rank', label: 'Agent rank', icon: 'rank' },
  { id: 'achievements', label: 'Achievements', icon: 'star' },
  { id: 'tutorials', label: 'Tutorials', icon: 'flag' },
  { id: 'library', label: 'Library', icon: 'download' },
  { id: 'settings', label: 'Settings', icon: 'gear' },
];

const screenVariants: Variants = {
  enter: (dir: number) => ({ opacity: 0, x: dir * 80, rotate: dir * 0.6, filter: 'blur(6px)' }),
  center: { opacity: 1, x: 0, rotate: 0, filter: 'blur(0px)', transition: { type: 'spring' as const, stiffness: 260, damping: 28 } },
  exit: (dir: number) => ({ opacity: 0, x: dir * -60, scale: 0.98, filter: 'blur(4px)', transition: { duration: 0.2 } }),
};

function Sidebar() {
  const { screen, go } = useStore();
  const save = useSave();
  const saved = useStore((s) => s.activeSaveId !== null);
  const trip = useTrip();
  const clientTrip = screen.startsWith('plan') && trip?.kind === 'client';
  const activeId = screen.startsWith('agency') || clientTrip ? 'agency' : screen.startsWith('plan') ? 'home' : screen;
  return (
    <motion.nav aria-label="Main" className="card"
      initial={{ x: -60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -60, opacity: 0 }} transition={{ ...spring, delay: 0.05 }}
      style={{ position: 'relative', zIndex: 1, width: 236, flexShrink: 0, padding: '22px 14px', display: 'flex', flexDirection: 'column', gap: 4, margin: 20, marginRight: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px 14px' }}>
        <motion.svg whileHover={{ rotate: [-6, 6, 0], scale: 1.08 }} width="42" height="42" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="56" fill="var(--primary)" />
          <path d="M60 22c-16 0-29 12-29 28 0 22 29 46 29 46s29-24 29-46c0-16-13-28-29-28z" fill="var(--card)" />
          <path d="M49 58c0-12 9-19 22-19 0 13-7 22-19 22l-3-3z" fill="var(--primary)" />
        </motion.svg>
        <span className="display" style={{ fontWeight: 700, fontSize: 28 }}>Itinera</span>
      </div>
      {NAV.map((n) => {
        const active = activeId === n.id;
        return (
          <button key={n.id} data-tour={n.tour} onMouseEnter={() => play('hover')}
            onClick={() => { play('tap'); go(n.id, -1); }}
            aria-current={active ? 'page' : undefined}
            style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 18, fontSize: 15, color: active ? 'var(--on-primary)' : 'var(--ink)', textAlign: 'left', transition: 'color .2s' }}>
            {active && <motion.span layoutId="nav-pill" transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 18, background: 'var(--primary)' }} />}
            <motion.span style={{ position: 'relative', display: 'flex' }} whileHover={{ rotate: -10, scale: 1.15 }}><Icon name={n.icon} /></motion.span>
            <span style={{ position: 'relative' }}>{n.label}</span>
          </button>
        );
      })}
      <div style={{ marginTop: 'auto', padding: 14, borderRadius: 18, background: 'var(--soft)', fontSize: 13, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ width: 14, height: 14, borderRadius: 5, background: save.color, flexShrink: 0 }} />
          <p style={{ fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{saved ? save.name : 'Quick play'}</p>
        </div>
        <p className="muted" style={{ fontSize: 12 }}><Counter value={save.points} /> Travel Points{saved ? '' : ' · not saved'}</p>
        <button className="chip" onClick={() => { play('whoosh'); go('title', -1); }} style={{ justifyContent: 'center', background: 'var(--card)' }}><Icon name="back" size={14} />Title screen</button>
      </div>
    </motion.nav>
  );
}

function CurrentScreen({ id }: { id: ScreenId }) {
  switch (id) {
    case 'home': return <Home />;
    case 'settings': return <Settings />;
    case 'coming-soon': return <ComingSoon />;
    case 'library': return <Library />;
    case 'rank': return <Rank />;
    case 'achievements': return <Achievements />;
    case 'tutorials': return <Tutorials />;
    case 'shop': return <Shop />;
    case 'scenarios': return <Scenarios />;
    case 'agency': return <Agency />;
    case 'agency-chat': return <Chat />;
    case 'agency-reel': return <Reel />;
    default: return <PlanFlow />;
  }
}

export default function App() {
  const { settings, screen, dir } = useStore();

  useEffect(() => { applyTheme(settings.theme); }, [settings.theme]);
  useEffect(() => { setSfxVolume(settings.sfx); }, [settings.sfx]);
  useEffect(() => { setMusicVolume(settings.music); }, [settings.music]);
  useEffect(() => { document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion); }, [settings.reduceMotion]);
  useEffect(() => { void setFullscreen(settings.fullscreen); }, [settings.fullscreen]);
  useEffect(() => {
    // F11 toggles fullscreen; Escape leaves it.
    const onKey = (e: KeyboardEvent) => {
      const fs = useStore.getState().settings.fullscreen;
      if (e.key === 'F11') { e.preventDefault(); play('pop'); useStore.getState().setSettings({ fullscreen: !fs }); }
      else if (e.key === 'Escape' && fs && !useStore.getState().tour) useStore.getState().setSettings({ fullscreen: false });
    };
    const onChange = () => { if (!document.fullscreenElement && useStore.getState().settings.fullscreen && !('__TAURI_INTERNALS__' in window)) useStore.getState().setSettings({ fullscreen: false }); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('fullscreenchange', onChange);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('fullscreenchange', onChange); };
  }, []);
  useEffect(() => {
    const start = () => { unlockAudio(); setAmbient(useStore.getState().settings.ambient); window.removeEventListener('pointerdown', start); };
    window.addEventListener('pointerdown', start);
    return () => window.removeEventListener('pointerdown', start);
  }, []);

  const onTitle = screen === 'title';
  const areaKey = screen.startsWith('plan') ? 'plan' : screen;

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? 'always' : 'never'}>
      <LayoutGroup>
        <div className="paper" style={{ height: '100%', display: 'flex', position: 'relative' }}>
          <Parallax />
          <AnimatePresence>{!onTitle && <Sidebar key="sidebar" />}</AnimatePresence>
          <main style={{ flex: 1, minWidth: 0, position: 'relative', zIndex: 1, overflow: 'hidden' }}>
            <AnimatePresence mode="popLayout" custom={dir} initial={false}>
              <motion.div key={areaKey} custom={dir} variants={screenVariants} initial="enter" animate="center" exit="exit"
                style={{ position: 'absolute', inset: 0 }}>
                {onTitle ? <Title /> : <CurrentScreen id={screen} />}
              </motion.div>
            </AnimatePresence>
          </main>
          <FxLayer />
          <Coach />
          {settings.debug && !onTitle && <DebugPanel />}
        </div>
      </LayoutGroup>
    </MotionConfig>
  );
}
