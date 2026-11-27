import type { ReactNode } from 'react';
import { motion } from 'motion/react';
import { useStore } from '../state/store';
import { THEMES } from '../theme/themes';
import { AMBIENTS, setAmbient, play } from '../audio/sound';
import { rise, stagger, Toggle, Slider, Segmented, spring } from '../components/ui';
import { dot } from '../lib/fx';
import { APP_VERSION } from '../lib/updater';
import { checkAchievements } from '../lib/progress';

function Row({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 20, padding: '14px 0', borderBottom: '2px dashed var(--line)' }}>
      <div><p style={{ fontWeight: 800 }}>{label}</p>{hint && <p className="muted" style={{ fontSize: 13 }}>{hint}</p>}</div>
      <div style={{ flexShrink: 0, minWidth: 0 }}>{children}</div>
    </div>
  );
}

export function Settings() {
  const { settings, setSettings, patchSave } = useStore();
  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <motion.div variants={rise}>
        <p className="eyebrow">Make it yours</p>
        <h1 style={{ fontSize: 40, fontWeight: 700 }}>Settings</h1>
      </motion.div>

      <motion.section variants={rise} className="card" style={{ padding: 24 }}>
        <h2 style={{ fontSize: 22, marginBottom: 14 }}>Theme</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 14 }}>
          {THEMES.map((t) => {
            const on = settings.theme === t.id;
            return (
              <motion.button key={t.id} aria-pressed={on} whileHover={{ y: -5, rotate: -1 }} whileTap={{ scale: 0.95 }}
                onMouseEnter={() => play('hover')}
                onClick={() => { play('pop'); setSettings({ theme: t.id }); patchSave((x) => ({ stats: { ...x.stats, themesTried: [...new Set([...x.stats.themesTried, t.id])] } })); checkAchievements(); dot(t.dark ? 'sleepy' : 'excited', t.dark ? `Ooh, cozy. ${t.name} it is.` : `${t.name} looks great!`); }}
                style={{ position: 'relative', borderRadius: 22, padding: 14, background: t.vars['--bg'], textAlign: 'left', color: t.vars['--ink'] }}>
                {on && <motion.span layoutId="theme-ring" transition={spring} style={{ position: 'absolute', inset: -5, borderRadius: 26, border: `4px solid ${t.vars['--primary']}` }} />}
                <div style={{ background: t.vars['--card'], borderRadius: 14, boxShadow: `0 4px 0 ${t.vars['--shadow']}`, padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ height: 8, width: '70%', borderRadius: 9, background: t.vars['--ink'] }} />
                  <div style={{ height: 22, borderRadius: 99, background: t.vars['--primary'] }} />
                </div>
                <div style={{ display: 'flex', gap: 4, marginTop: 10 }}>
                  {['--primary', '--sky', '--sun', '--coral'].map((k) => <span key={k} style={{ width: 16, height: 16, borderRadius: 99, background: t.vars[k] }} />)}
                </div>
                <p className="display" style={{ fontSize: 18, marginTop: 8 }}>{t.name}</p>
                <p style={{ fontSize: 12, opacity: 0.75 }}>{t.blurb}</p>
              </motion.button>
            );
          })}
        </div>
      </motion.section>

      <motion.section variants={rise} className="card" style={{ padding: '10px 24px' }}>
        <Row label="Sound effects" hint="Clicks, pops and stamps"><div style={{ width: 220 }}><Slider label="Sound effects volume" value={settings.sfx} min={0} max={1} step={0.05} onChange={(v) => setSettings({ sfx: v })} /></div></Row>
        <Row label="Music volume"><div style={{ width: 220 }}><Slider label="Music volume" value={settings.music} min={0} max={1} step={0.05} onChange={(v) => setSettings({ music: v })} /></div></Row>
        <Row label="Ambient music" hint="Gentle generated melodies">
          <Segmented id="ambient" value={settings.ambient} options={AMBIENTS.map((a) => ({ value: a.id, label: a.name }))} onChange={(v) => { setSettings({ ambient: v }); setAmbient(v); }} />
        </Row>
        <Row label="Fullscreen" hint="Or press F11 any time. Esc leaves fullscreen."><Toggle label="Fullscreen" on={settings.fullscreen} onChange={(v) => setSettings({ fullscreen: v })} /></Row>
        <Row label="Reduce motion" hint="Turns off tilting, trails and big transitions"><Toggle label="Reduce motion" on={settings.reduceMotion} onChange={(v) => setSettings({ reduceMotion: v })} /></Row>
        <Row label="Dot's tips" hint="Speech bubbles with hints"><Toggle label="Dot's tips" on={settings.hints} onChange={(v) => setSettings({ hints: v })} /></Row>
        <Row label="Difficulty" hint="Advanced adds monthly rent, harsher reviews and more resorts selling out on busy dates">
          <Segmented id="diff" value={settings.difficulty} options={[{ value: 'basic', label: 'Basic' }, { value: 'advanced', label: 'Advanced' }]} onChange={(v) => setSettings({ difficulty: v })} />
        </Row>
        <Row label="Debug mode" hint="Shows a Debug button with time travel: skip days, jump to a season, a featured client or a callback"><Toggle label="Debug mode" on={settings.debug} onChange={(v) => { setSettings({ debug: v }); dot(v ? 'curious' : 'happy', v ? 'Debug mode on. Look for the Debug button in the bottom left.' : 'Debug mode off.'); }} /></Row>
        <Row label="Replay tutorials" hint="Tours play again the next time you visit each screen"><button className="chip" onClick={() => { play('tap'); setSettings({ toursSeen: [] }); }}>Reset tours</button></Row>
        <Row label="Version"><span className="muted">v{APP_VERSION} · Walt Disney World + Universal Orlando packs 2027.1</span></Row>
      </motion.section>
    </motion.div>
  );
}
