import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSave, useStore } from '../state/store';
import { SEASONS, seasonLabel } from '../data/agency';
import { addDays, fmtDate } from '../data/seasons';
import { skipDays, teleport, daysBetween, AGENCY_START } from '../lib/agency';
import { Pressable, Segmented, Icon, spring } from './ui';
import { play } from '../audio/sound';

type Mode = 'run' | 'teleport';

/** Season start dates from the first in-game day out a few years. */
function seasonStarts() {
  const out: string[] = [];
  for (let y = 2027; y <= 2030; y++) for (const m of ['03', '06', '09', '12']) out.push(`${y}-${m}-01`);
  return out.filter((d) => d >= AGENCY_START);
}

/** Debug tools, shown when Debug mode is on in Settings. Lets you skip to any point in the game. */
export function DebugPanel() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('run');
  const a = useSave().agency;
  const [date, setDate] = useState(a.day);
  const go = useStore((s) => s.go);

  const jump = (to: string) => {
    if (!a.started) return;
    if (mode === 'teleport' || to <= a.day) teleport(to);
    else skipDays(daysBetween(a.day, to));
    setDate(to);
  };

  const featured = SEASONS.flatMap((s) => s.featured).filter((f) => !a.clients.some((c) => c.id === f.id)).sort((x, y) => x.arrived.localeCompare(y.arrived));
  const callbacks = a.pending.slice().sort((x, y) => x.day.localeCompare(y.day)).map((p) => ({ ...p, family: a.clients.find((c) => c.id === p.fromId)?.family ?? '?' }));
  const seasons = seasonStarts().filter((d) => d > a.day).slice(0, 5);
  const small = { padding: '7px 12px', fontSize: 13 };

  return (
    <div style={{ position: 'fixed', bottom: 16, left: 276, zIndex: 130, display: 'flex', flexDirection: 'column-reverse', alignItems: 'flex-start', gap: 8 }}>
      <motion.button whileHover={{ scale: 1.06, rotate: -2 }} whileTap={{ scale: 0.94 }} onMouseEnter={() => play('hover')} onClick={() => { play('pop'); setOpen(!open); }}
        aria-expanded={open} className="chip" style={{ background: 'var(--ink)', color: 'var(--bg)', fontSize: 13, padding: '8px 14px', boxShadow: '0 3px 0 var(--shadow)' }}>
        <Icon name="gear" size={14} />Debug
      </motion.button>
      <AnimatePresence>
        {open && (
          <motion.section initial={{ opacity: 0, y: 12, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.95 }} transition={spring}
            className="card scroll" style={{ width: 360, maxHeight: 'calc(100vh - 80px)', padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div>
              <p className="eyebrow">Debug · Time travel</p>
              <p className="display" style={{ fontSize: 22 }}>{fmtDate(a.day, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</p>
              <p className="muted" style={{ fontSize: 13 }}>{seasonLabel(a.day)}</p>
            </div>

            {!a.started ? (
              <>
                <p className="muted" style={{ fontSize: 14 }}>Open your agency first, then you can jump around the calendar.</p>
                <Pressable style={small} onClick={() => go('agency', 1)}>Go to My agency</Pressable>
              </>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <Segmented id="debug-mode" value={mode} onChange={setMode} options={[{ value: 'run', label: 'Run each day' }, { value: 'teleport', label: 'Teleport' }]} />
                  <p className="muted" style={{ fontSize: 12 }}>
                    {mode === 'run' ? 'Plays every day in between: clients arrive and leave, rent is paid, callbacks fire.' : 'Jumps straight there. Only that day\'s callers arrive, and nothing in between happens.'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {[1, 7, 30, 90].map((n) => <Pressable key={n} variant="soft" style={small} onClick={() => jump(addDays(a.day, n))}>+{n} day{n > 1 ? 's' : ''}</Pressable>)}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <p style={{ fontWeight: 800, fontSize: 14 }}>Jump to a season</p>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {seasons.map((d) => <button key={d} className="chip" onClick={() => jump(d)} style={{ fontSize: 12 }}>{seasonLabel(d)}</button>)}
                  </div>
                </div>

                {featured.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <p style={{ fontWeight: 800, fontSize: 14 }}>Jump to a featured client</p>
                    {featured.map((f) => (
                      <button key={f.id} className="chip" onClick={() => jump(f.arrived)} style={{ justifyContent: 'space-between', fontSize: 12 }}>
                        <span>The {f.family}s{f.destination === 'uor' ? ' · Universal' : ''}</span><span className="muted">{fmtDate(f.arrived)}</span>
                      </button>
                    ))}
                  </div>
                )}

                {callbacks.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <p style={{ fontWeight: 800, fontSize: 14 }}>Jump to a callback</p>
                    {callbacks.map((p, i) => (
                      <button key={i} className="chip" onClick={() => jump(p.day)} style={{ justifyContent: 'space-between', fontSize: 12 }}>
                        <span>{p.kind === 'return' ? `The ${p.family}s come back` : `The ${p.family}s' referral calls`}</span><span className="muted">{fmtDate(p.day)}</span>
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => { e.preventDefault(); if (date >= AGENCY_START) jump(date); }} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="date" value={date} min={AGENCY_START} onChange={(e) => setDate(e.target.value)} aria-label="Jump to date" style={{ flex: 1, padding: '8px 10px', fontSize: 14 }} />
                  <Pressable type="submit" style={small}>Go</Pressable>
                </form>
                {mode === 'run' && date < a.day && <p className="muted" style={{ fontSize: 12 }}>Going back in time always teleports.</p>}
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
