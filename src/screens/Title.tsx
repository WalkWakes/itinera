import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, type SaveSlot } from '../state/store';
import { Pressable, Icon, Badge, spring } from '../components/ui';
import { Dot } from '../components/Dot';
import { rankOf } from '../lib/rank';
import { play } from '../audio/sound';
import { dot, useFx } from '../lib/fx';
import { APP_VERSION } from '../lib/updater';

type Panel = 'menu' | 'saves' | 'new';

function SaveRow({ s, onLoad }: { s: SaveSlot; onLoad: () => void }) {
  const { renameSave, duplicateSave, deleteSave } = useStore();
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const r = rankOf(s.xp);
  const exportSave = () => {
    const blob = new Blob([JSON.stringify({ itinera: 2, save: s }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${s.name.replace(/[^\w-]+/g, '_')}.itinera.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  return (
    <motion.li layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.6, rotate: 6 }}
      style={{ listStyle: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: 12, borderRadius: 20, background: 'var(--soft)' }}>
      <motion.div whileHover={{ rotate: 12, scale: 1.1 }} style={{ width: 44, height: 44, borderRadius: 14, background: s.color, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        {editing ? (
          <input autoFocus aria-label="Save name" defaultValue={s.name} onBlur={(e) => { renameSave(s.id, e.target.value || s.name); setEditing(false); }}
            onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} style={{ width: '100%', padding: '6px 10px' }} />
        ) : <p style={{ fontWeight: 800, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</p>}
        <p className="muted" style={{ fontSize: 12 }}>Lv {r.level} {r.name} · {s.trips.length} trips · {new Date(s.lastPlayed).toLocaleDateString()}</p>
      </div>
      <Pressable style={{ padding: '9px 16px', fontSize: 14 }} onClick={onLoad}>Play</Pressable>
      <button aria-label="Rename" onClick={() => { play('tap'); setEditing(true); }} style={{ padding: 6 }}><Icon name="edit" size={18} /></button>
      <button aria-label="Duplicate" onClick={() => { play('pop'); duplicateSave(s.id); }} style={{ padding: 6 }}><Icon name="copy" size={18} /></button>
      <button aria-label="Export" onClick={() => { play('tap'); exportSave(); }} style={{ padding: 6 }}><Icon name="download" size={18} /></button>
      {confirm ? (
        <button onClick={() => { play('whoosh'); deleteSave(s.id); }} className="chip" style={{ background: 'var(--coral)', color: '#fff' }}>Delete?</button>
      ) : (
        <button aria-label="Delete" onClick={() => { play('error'); setConfirm(true); setTimeout(() => setConfirm(false), 3500); }} style={{ padding: 6 }}><Icon name="trash" size={18} /></button>
      )}
    </motion.li>
  );
}

export function Title() {
  const { saves, loadSave, createSave, importSave, go } = useStore();
  const [panel, setPanel] = useState<Panel>('menu');
  const [name, setName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const last = saves.slice().sort((a, b) => b.lastPlayed - a.lastPlayed)[0];
  const enter = (id: string | null) => { loadSave(id); play('whoosh'); go('home', 1); };

  useEffect(() => { dot('happy', 'Welcome to Itinera! Start a new game, or pick up where you left off.'); }, []);

  const letters = 'Itinera'.split('');
  return (
    <div style={{ height: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 56, padding: 40, position: 'relative', zIndex: 1 }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 18 }}>
        <motion.svg initial={{ scale: 0, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 0.1 }}
          whileHover={{ rotate: [0, -8, 8, 0], scale: 1.06 }} width="150" height="150" viewBox="0 0 120 120" aria-hidden="true">
          <circle cx="60" cy="60" r="56" fill="var(--primary)" />
          <circle cx="60" cy="60" r="56" fill="none" stroke="var(--primary-deep)" strokeWidth="4" strokeDasharray="2 9" strokeLinecap="round" />
          <path d="M60 22c-16 0-29 12-29 28 0 22 29 46 29 46s29-24 29-46c0-16-13-28-29-28z" fill="var(--card)" />
          <path d="M49 58c0-12 9-19 22-19 0 13-7 22-19 22l-3-3z" fill="var(--primary)" />
        </motion.svg>
        <h1 aria-label="Itinera" className="display" style={{ fontSize: 96, fontWeight: 700, display: 'flex', lineHeight: 1 }}>
          {letters.map((l, i) => (
            <motion.span key={i} aria-hidden initial={{ y: 60, opacity: 0, rotate: -10 }} animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 14, delay: 0.3 + i * 0.06 }}
              whileHover={{ y: -12, color: 'var(--primary)', transition: { duration: 0.15 } }} style={{ display: 'inline-block' }}>{l}</motion.span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }} className="muted" style={{ fontSize: 18, fontWeight: 800 }}>Plan it. Live it.</motion.p>
        <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 1, ...spring }}>
          <Dot size={150} onPoke={() => dot('excited', 'Hee hee! That tickles.')} />
        </motion.div>
      </div>

      <motion.div layout initial={{ x: 60, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.5, ...spring }}
        className="card" style={{ width: 'min(520px, 100%)', padding: 26, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <AnimatePresence mode="wait">
          {panel === 'menu' && (
            <motion.div key="menu" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {last && (
                <Pressable style={{ justifyContent: 'space-between', padding: '18px 24px' }} onClick={() => enter(last.id)}>
                  <span style={{ textAlign: 'left' }}><span style={{ display: 'block', fontSize: 18 }}>Continue</span><span style={{ display: 'block', fontSize: 13, opacity: 0.85 }}>{last.name}</span></span>
                  <Icon name="next" />
                </Pressable>
              )}
              <Pressable variant={last ? 'soft' : 'primary'} style={{ justifyContent: 'flex-start', padding: '16px 24px' }} onClick={() => { setPanel('new'); setName(`Save ${saves.length + 1}`); }}><Icon name="plus" />New game</Pressable>
              {saves.length > 0 && <Pressable variant="soft" style={{ justifyContent: 'flex-start', padding: '16px 24px' }} onClick={() => setPanel('saves')}><Icon name="save" />Load game <Badge>{saves.length}</Badge></Pressable>}
              <Pressable variant="soft" style={{ justifyContent: 'flex-start', padding: '16px 24px' }} onClick={() => { enter(null); dot('happy', 'Quick play! Nothing gets saved, so go wild.'); }}><Icon name="sparkle" />Quick play <span className="muted" style={{ fontSize: 13, marginLeft: 'auto' }}>No saving</span></Pressable>
              <div style={{ display: 'flex', gap: 10 }}>
                <Pressable variant="ghost" style={{ flex: 1 }} onClick={() => go('library', 1)}><Icon name="download" size={18} />Library</Pressable>
                <Pressable variant="ghost" style={{ flex: 1 }} onClick={() => go('settings', 1)}><Icon name="gear" size={18} />Settings</Pressable>
              </div>
            </motion.div>
          )}
          {panel === 'new' && (
            <motion.form key="new" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              onSubmit={(e) => { e.preventDefault(); const id = createSave(name.trim()); play('success'); enter(id); useFx.getState().hop(); }}
              style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 style={{ fontSize: 26 }}>New game</h2>
              <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span style={{ fontWeight: 800, fontSize: 14 }}>Save name</span>
                <input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <p className="muted" style={{ fontSize: 13 }}>Each save has its own Career, rank, Travel Points and achievements.</p>
              <div style={{ display: 'flex', gap: 10 }}>
                <Pressable variant="soft" onClick={() => setPanel('menu')}><Icon name="back" size={18} />Back</Pressable>
                <Pressable type="submit" style={{ flex: 1 }}>Start</Pressable>
              </div>
            </motion.form>
          )}
          {panel === 'saves' && (
            <motion.div key="saves" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Pressable variant="soft" aria-label="Back" style={{ padding: 10 }} onClick={() => setPanel('menu')}><Icon name="back" size={18} /></Pressable>
                <h2 style={{ fontSize: 26, flex: 1 }}>Your saves</h2>
                <Pressable variant="ghost" style={{ padding: '10px 14px', fontSize: 14 }} onClick={() => fileRef.current?.click()}><Icon name="upload" size={16} />Import</Pressable>
                <input ref={fileRef} type="file" accept=".json" hidden onChange={async (e) => {
                  const f = e.target.files?.[0]; e.target.value = '';
                  if (!f) return;
                  try { const ok = importSave(JSON.parse(await f.text())); play(ok ? 'success' : 'error'); dot(ok ? 'excited' : 'worried', ok ? 'Save imported!' : "That file isn't an Itinera save."); }
                  catch { play('error'); dot('worried', "That file isn't an Itinera save."); }
                }} />
              </div>
              <motion.ul layout className="scroll" style={{ margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 380 }}>
                <AnimatePresence>
                  {saves.slice().sort((a, b) => b.lastPlayed - a.lastPlayed).map((s) => <SaveRow key={s.id} s={s} onLoad={() => enter(s.id)} />)}
                </AnimatePresence>
              </motion.ul>
              {saves.length === 0 && <p className="muted">No saves yet.</p>}
            </motion.div>
          )}
        </AnimatePresence>
        <p className="muted" style={{ fontSize: 12, textAlign: 'center', marginTop: 4 }}>v{APP_VERSION} · Press F11 for fullscreen</p>
      </motion.div>
    </div>
  );
}
