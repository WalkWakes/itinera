import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore } from '../state/store';
import { BUILT_IN_PACKS, fetchPacks, type Pack } from '../data/content';
import { Pressable, Badge, rise, stagger, TiltCard, Icon } from '../components/ui';
import { dot } from '../lib/fx';
import { play } from '../audio/sound';

export function Library() {
  const { settings, setSettings } = useStore();
  const [packs, setPacks] = useState<Pack[]>(BUILT_IN_PACKS);
  const [busy, setBusy] = useState<Record<string, number>>({});
  const [watch, setWatch] = useState<string[]>([]);

  useEffect(() => {
    dot('curious', 'Your Library holds the destinations on this device. More are on the way!');
    fetchPacks().then(setPacks);
  }, []);

  const installed = settings.installedPacks;
  const install = (p: Pack) => {
    if (p.status !== 'available') return;
    let pct = 0;
    const tick = () => {
      pct += 8 + Math.random() * 14;
      if (pct >= 100) {
        setBusy((b) => { const n = { ...b }; delete n[p.id]; return n; });
        setSettings({ installedPacks: [...new Set([...installed, p.id])] });
        play('success');
        dot('excited', `${p.name} installed!`);
        return;
      }
      setBusy((b) => ({ ...b, [p.id]: pct }));
      setTimeout(tick, 120);
    };
    play('tap');
    tick();
  };
  const remove = (p: Pack) => { play('whoosh'); setSettings({ installedPacks: installed.filter((x) => x !== p.id) }); };

  const mine = packs.filter((p) => installed.includes(p.id) || p.status === 'built-in');
  const more = packs.filter((p) => !mine.includes(p));
  const total = mine.reduce((n, p) => n + p.sizeMb, 0);

  const Card = ({ p }: { p: Pack }) => {
    const have = installed.includes(p.id) || p.status === 'built-in';
    const pct = busy[p.id];
    return (
      <motion.div layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.85 }}>
        <TiltCard style={{ width: '100%', padding: 0 }}>
          <div style={{ height: 96, background: p.hue, position: 'relative', overflow: 'hidden' }}>
            <motion.div animate={{ x: [0, 20, 0] }} transition={{ repeat: Infinity, duration: 6 }} style={{ position: 'absolute', right: 20, top: 16, width: 70, height: 70, borderRadius: 99, background: 'rgba(255,255,255,.25)' }} />
            <motion.div animate={{ y: [0, -8, 0] }} transition={{ repeat: Infinity, duration: 4 }} style={{ position: 'absolute', left: 24, bottom: -20, width: 90, height: 60, borderRadius: 30, background: 'rgba(255,255,255,.18)' }} />
          </div>
          <div style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <div><h2 style={{ fontSize: 20 }}>{p.name}</h2><p className="muted" style={{ fontSize: 13 }}>{p.region}</p></div>
              {p.status === 'built-in' ? <Badge tone="ok">Included</Badge> : have ? <Badge tone="ok">Installed</Badge> : p.status === 'coming-soon' ? <Badge tone="sun">Coming soon</Badge> : <Badge tone="sky">{p.sizeMb} MB</Badge>}
            </div>
            <p className="muted" style={{ fontSize: 14 }}>{p.blurb}</p>
            {pct !== undefined ? (
              <div style={{ height: 12, borderRadius: 99, background: 'var(--soft)', overflow: 'hidden' }}><motion.div animate={{ width: `${pct}%` }} style={{ height: '100%', background: 'var(--primary)' }} /></div>
            ) : p.status === 'built-in' ? (
              <p className="muted" style={{ fontSize: 12 }}>Version {p.version} · ships with the game</p>
            ) : have ? (
              <Pressable variant="ghost" onClick={() => remove(p)}><Icon name="trash" size={16} />Remove from device</Pressable>
            ) : p.status === 'available' ? (
              <Pressable onClick={() => install(p)}><Icon name="download" size={18} />Download</Pressable>
            ) : (
              <Pressable variant={watch.includes(p.id) ? 'soft' : 'ghost'} onClick={() => { setWatch((w) => w.includes(p.id) ? w.filter((x) => x !== p.id) : [...w, p.id]); dot('excited', `I'll let you know in the launcher when ${p.name} is ready.`); }}>
                {watch.includes(p.id) ? 'Watching' : 'Notify me'}
              </Pressable>
            )}
          </div>
        </TiltCard>
      </motion.div>
    );
  };

  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 22 }}>
      <motion.div variants={rise}>
        <p className="eyebrow">Destinations</p>
        <h1 style={{ fontSize: 40, fontWeight: 700 }}>Library</h1>
        <p className="muted">Pick which destinations live on this device. Using {total.toFixed(1)} MB.</p>
      </motion.div>
      <motion.h2 variants={rise} style={{ fontSize: 22 }}>On this device</motion.h2>
      <motion.div layout style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        <AnimatePresence mode="popLayout">{mine.map((p) => <Card key={p.id} p={p} />)}</AnimatePresence>
      </motion.div>
      <motion.h2 variants={rise} style={{ fontSize: 22 }}>More destinations</motion.h2>
      <motion.div layout style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        <AnimatePresence mode="popLayout">{more.map((p) => <Card key={p.id} p={p} />)}</AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
