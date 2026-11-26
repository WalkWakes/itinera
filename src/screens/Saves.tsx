import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, type SaveSlot } from '../state/store';
import { Pressable, Icon, rise, stagger, Badge } from '../components/ui';
import { rankOf } from '../lib/rank';
import { dot } from '../lib/fx';
import { play } from '../audio/sound';

export function Saves() {
  const { saves, activeSaveId, createSave, renameSave, duplicateSave, deleteSave, useSave, importSave } = useStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const exportSave = (s: SaveSlot) => {
    const blob = new Blob([JSON.stringify({ itinera: 1, save: s }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${s.name.replace(/[^\w-]+/g, '_')}.itinera.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    dot('excited', 'Exported! Keep that file safe.');
  };

  const onImport = async (f: File) => {
    try {
      const j = JSON.parse(await f.text());
      if (!j?.save?.trips) throw new Error('bad');
      importSave(j.save);
      play('success');
      dot('excited', `Imported "${j.save.name}"!`);
    } catch {
      play('error');
      dot('worried', "Hmm, that file doesn't look like an Itinera save.");
    }
  };

  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <p className="eyebrow">Your progress</p>
          <h1 style={{ fontSize: 40, fontWeight: 700 }}>Saves</h1>
          <p className="muted" style={{ marginTop: 4 }}>Make as many as you like, or play without saving at all.</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Pressable variant="soft" onClick={() => fileRef.current?.click()}><Icon name="upload" size={18} />Import</Pressable>
          <Pressable onClick={() => { const id = createSave(''); setEditing(id); play('success'); dot('excited', 'New save made. Name it whatever you like!'); }}><Icon name="plus" size={18} />New save</Pressable>
          <input ref={fileRef} type="file" accept=".json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void onImport(f); e.target.value = ''; }} />
        </div>
      </motion.div>

      <motion.div variants={rise} layout className="card" style={{ padding: 20, display: 'flex', alignItems: 'center', gap: 16, boxShadow: activeSaveId === null ? '0 0 0 4px var(--primary), 0 8px 0 4px var(--primary-deep)' : undefined }}>
        <div style={{ width: 52, height: 52, borderRadius: 18, background: 'var(--soft)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="sparkle" size={26} /></div>
        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: 800, fontSize: 17 }}>Quick play</p>
          <p className="muted" style={{ fontSize: 14 }}>Plan freely. Nothing is saved when you close the game.</p>
        </div>
        {activeSaveId === null ? <Badge tone="ok">Playing</Badge> : <Pressable variant="soft" onClick={() => { useSave(null); dot('happy', 'Quick play it is. Nothing gets saved.'); }}>Play</Pressable>}
      </motion.div>

      <motion.div layout style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 18 }}>
        <AnimatePresence>
          {saves.map((s) => {
            const r = rankOf(s.xp);
            const active = s.id === activeSaveId;
            return (
              <motion.div key={s.id} layout initial={{ opacity: 0, y: 30, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.5, rotate: 8, transition: { duration: 0.25 } }}
                className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12, boxShadow: active ? '0 0 0 4px var(--primary), 0 8px 0 4px var(--primary-deep)' : undefined }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <motion.div whileHover={{ rotate: 12, scale: 1.1 }} style={{ width: 48, height: 48, borderRadius: 16, background: s.color, flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {editing === s.id ? (
                      <input autoFocus aria-label="Save name" defaultValue={s.name} onBlur={(e) => { renameSave(s.id, e.target.value || s.name); setEditing(null); }}
                        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} style={{ width: '100%', padding: '8px 12px' }} />
                    ) : (
                      <p style={{ fontWeight: 800, fontSize: 17, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name}</p>
                    )}
                    <p className="muted" style={{ fontSize: 13 }}>{r.name} · {s.trips.length} trip{s.trips.length === 1 ? '' : 's'} · {new Date(s.createdAt).toLocaleDateString()}</p>
                  </div>
                  {active && <Badge tone="ok">Playing</Badge>}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {!active && <Pressable style={{ padding: '10px 18px', fontSize: 14 }} onClick={() => { useSave(s.id); dot('excited', `Loaded "${s.name}".`); }}>Load</Pressable>}
                  <Pressable variant="ghost" aria-label="Rename" style={{ padding: '10px 12px' }} onClick={() => setEditing(s.id)}><Icon name="edit" size={18} /></Pressable>
                  <Pressable variant="ghost" aria-label="Duplicate" style={{ padding: '10px 12px' }} onClick={() => { duplicateSave(s.id); play('pop'); }}><Icon name="copy" size={18} /></Pressable>
                  <Pressable variant="ghost" aria-label="Export" style={{ padding: '10px 12px' }} onClick={() => exportSave(s)}><Icon name="download" size={18} /></Pressable>
                  {confirm === s.id ? (
                    <Pressable variant="dark" style={{ padding: '10px 16px', fontSize: 14, background: 'var(--coral)', color: '#fff', boxShadow: 'none' }} onClick={() => { deleteSave(s.id); setConfirm(null); play('whoosh'); dot('worried', 'Save deleted. It cannot be undone.'); }}>Delete forever?</Pressable>
                  ) : (
                    <Pressable variant="ghost" aria-label="Delete" style={{ padding: '10px 12px' }} onClick={() => { setConfirm(s.id); play('error'); setTimeout(() => setConfirm((c) => (c === s.id ? null : c)), 3500); }}><Icon name="trash" size={18} /></Pressable>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
