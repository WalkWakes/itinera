import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrips } from '../state/store';
import { dot } from '../lib/fx';
import { rankOf } from '../lib/rank';
import { checkForUpdate, installUpdate, APP_VERSION, type UpdateState } from '../lib/updater';
import { Pressable, TiltCard, Icon, rise, stagger, Counter, Badge } from '../components/ui';
import { costOf, money } from '../lib/cost';
import { fmtDate } from '../data/seasons';
import { resortById } from '../data/resorts';
import { play } from '../audio/sound';

let cachedUpdate: UpdateState = { kind: 'idle' };

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Up late planning?';
  if (h < 12) return 'Good morning!';
  if (h < 17) return 'Good afternoon!';
  if (h < 22) return 'Good evening!';
  return 'Up late planning?';
}

function UpdateCard() {
  const [u, setU] = useState<UpdateState>(cachedUpdate);
  useEffect(() => {
    if (cachedUpdate.kind !== 'idle') return;
    setU({ kind: 'checking' });
    checkForUpdate().then((r) => { cachedUpdate = r; setU(r); if (r.kind === 'available') { dot('excited', `Ooh! Version ${r.version} is ready to download.`); } });
  }, []);
  const [notes, setNotes] = useState(false);

  if (u.kind !== 'available' && u.kind !== 'downloading' && u.kind !== 'ready') {
    return (
      <motion.div variants={rise} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <Badge tone={u.kind === 'error' ? 'warn' : 'ok'}>
          {u.kind === 'checking' ? 'Checking for updates…' : u.kind === 'error' ? 'Could not check for updates' : `Up to date · v${APP_VERSION}`}
        </Badge>
        {u.kind !== 'checking' && (
          <button className="muted" style={{ fontSize: 13, textDecoration: 'underline' }} onClick={() => { play('tap'); cachedUpdate = { kind: 'idle' }; setU({ kind: 'checking' }); checkForUpdate().then((r) => { cachedUpdate = r; setU(r); }); }}>Check again</button>
        )}
      </motion.div>
    );
  }
  const pct = u.kind === 'downloading' ? u.pct : u.kind === 'ready' ? 100 : 0;
  return (
    <motion.section variants={rise} layout aria-label="Update available"
      style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, background: '#2B3350', color: '#FBF6E9', borderRadius: 28, boxShadow: '0 6px 0 #141A30', padding: '22px 26px', position: 'relative', overflow: 'hidden' }}>
      <motion.div animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}
        style={{ width: 60, height: 60, borderRadius: 20, background: '#F6C945', color: '#2B3350', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Icon name="download" size={30} /></motion.div>
      <div style={{ flex: '1 1 280px', minWidth: 0 }}>
        <p className="eyebrow" style={{ color: '#F6C945' }}>New update available</p>
        <p className="display" style={{ fontSize: 24, margin: '4px 0 2px' }}>Version {u.version}</p>
        <AnimatePresence initial={false}>
          {notes && u.kind === 'available' && (
            <motion.p initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ fontSize: 14, color: '#D6D9E6', whiteSpace: 'pre-line', overflow: 'hidden' }}>{u.notes}</motion.p>
          )}
        </AnimatePresence>
        {u.kind !== 'available' && (
          <div style={{ height: 10, borderRadius: 99, background: '#454E73', marginTop: 8, overflow: 'hidden' }}>
            <motion.div animate={{ width: `${pct}%` }} style={{ height: '100%', background: '#F6C945', borderRadius: 99 }} />
          </div>
        )}
      </div>
      {u.kind === 'available' && (
        <div style={{ display: 'flex', gap: 10 }}>
          <Pressable variant="ghost" style={{ color: '#FBF6E9', boxShadow: 'inset 0 0 0 2px #59618A' }} onClick={() => setNotes((v) => !v)}>{notes ? 'Hide notes' : 'Patch notes'}</Pressable>
          <Pressable variant="sun" onClick={() => {
            setU({ kind: 'downloading', version: u.version, pct: 0 });
            installUpdate((p) => setU({ kind: p >= 100 ? 'ready' : 'downloading', version: u.version, pct: p })).catch((e) => setU({ kind: 'error', message: String(e) }));
          }}>Update now</Pressable>
        </div>
      )}
    </motion.section>
  );
}

export function Home() {
  const { go, newTrip, openTrip, deleteTrip, showComingSoon } = useStore();
  const save = useStore((s) => s.saves.find((x) => x.id === s.activeSaveId));
  const trips = useTrips();
  const r = rankOf(save?.xp ?? 0);

  useEffect(() => {
    const h = new Date().getHours();
    if (h >= 22 || h < 5) dot('sleepy', "It's late! One more trip, then bed?");
    else dot('happy', trips.length ? 'Welcome back! Pick up where you left off, or dream up something new.' : "Hi, I'm Dot! Let's plan your first trip. Try Free Plan.");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = () => { newTrip(); go('plan-setup', 1); };

  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit"
      style={{ height: '100%', padding: '28px 28px 120px', display: 'flex', flexDirection: 'column', gap: 24 }}>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
        <div>
          <p className="muted" style={{ fontSize: 15, fontWeight: 800 }}>{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</p>
          <h1 style={{ fontSize: 42, fontWeight: 700, marginTop: 4 }}>{greeting()}</h1>
        </div>
        <TiltCard ariaLabel="Agent rank" onClick={() => showComingSoon('Travel Agent Rank')} style={{ display: 'flex', alignItems: 'center', gap: 14, borderRadius: 999, padding: '10px 22px 10px 10px' }}>
          <motion.div whileHover={{ rotate: 360 }} transition={{ duration: 0.6 }} className="display" style={{ width: 46, height: 46, borderRadius: 99, background: 'var(--sun)', color: '#3D3A33', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 20 }}>{r.level}</motion.div>
          <div style={{ minWidth: 170 }}>
            <p style={{ fontWeight: 800, fontSize: 15 }}>{r.name}</p>
            <div style={{ height: 10, borderRadius: 99, background: 'var(--soft)', marginTop: 6, overflow: 'hidden' }}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${Math.max(3, r.pct * 100)}%` }} transition={{ delay: 0.4, type: 'spring', stiffness: 80, damping: 14 }} style={{ height: '100%', background: 'var(--primary)', borderRadius: 99 }} />
            </div>
            <p className="muted" style={{ fontSize: 12, marginTop: 4 }}>{save ? <><Counter value={r.xp} /> / {r.next.toLocaleString()} XP</> : 'Make a save to earn XP'}</p>
          </div>
        </TiltCard>
      </motion.div>

      <UpdateCard />

      <motion.div variants={stagger} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
        <motion.div variants={rise}>
          <TiltCard layoutId="mode-free" ariaLabel="Start a Free Plan trip" onClick={start} style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 12, width: '100%', minHeight: 230 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><Badge tone="sky">FREE PLAN</Badge><span className="muted" style={{ fontSize: 13, fontWeight: 800 }}>Sandbox</span></div>
            <h2 style={{ fontSize: 30 }}>Dream trip</h2>
            <p className="muted" style={{ fontSize: 15 }}>Your trip, your rules. Pick flights, a resort and tickets with real 2027 pricing.</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}><span className="chip">Overview</span><span className="chip" style={{ opacity: 0.5 }}>Full simulation · v0.3</span></div>
          </TiltCard>
        </motion.div>
        <motion.div variants={rise}>
          <TiltCard ariaLabel="Scenario mode, coming soon" onClick={() => showComingSoon('Scenario mode')} style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 12, width: '100%', minHeight: 230 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><Badge tone="warn">SCENARIO</Badge><span className="muted" style={{ fontSize: 13, fontWeight: 800 }}>Coming in v0.2</span></div>
            <h2 style={{ fontSize: 30 }}>Plan for a client</h2>
            <p className="muted" style={{ fontSize: 15 }}>Get a family, a budget and a wish list. Hit their goals to earn agent XP.</p>
            <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}><span className="chip">Overview</span><span className="chip">Full simulation</span></div>
          </TiltCard>
        </motion.div>
      </motion.div>

      {trips.length > 0 && (
        <motion.section variants={rise} aria-label="Your trips" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: 22 }}>Your trips</h2>
          <motion.div layout style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
            <AnimatePresence>
              {trips.slice().reverse().map((t) => {
                const c = costOf(t);
                const res = resortById(t.resortId);
                return (
                  <motion.div key={t.id} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6, rotate: -6 }}
                    className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <p style={{ fontWeight: 800, fontSize: 16 }}>{t.name}</p>
                      {t.done ? <Badge tone="ok">Booked</Badge> : <Badge>In progress</Badge>}
                    </div>
                    <p className="muted" style={{ fontSize: 13 }}>{fmtDate(t.checkIn)} · {t.nights} nights · {t.guests.length} guests{res ? ` · ${res.name.replace("Disney's ", '')}` : ''}</p>
                    <p className="display" style={{ fontSize: 22 }}>{money(c.total)}</p>
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <Pressable style={{ padding: '10px 18px', fontSize: 14 }} onClick={() => { openTrip(t.id); go(t.done ? 'plan-review' : 'plan-setup', 1); }}>{t.done ? 'View' : 'Resume'}</Pressable>
                      <Pressable variant="ghost" aria-label={`Delete ${t.name}`} style={{ padding: '10px 14px' }} onClick={() => { deleteTrip(t.id); play('whoosh'); }}><Icon name="trash" size={18} /></Pressable>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </motion.section>
      )}
    </motion.div>
  );
}
