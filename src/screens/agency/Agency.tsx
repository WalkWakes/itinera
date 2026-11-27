import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSave, useStore } from '../../state/store';
import { prestigeTier, UPGRADES, SEASONS, type Client } from '../../data/agency';
import { fmtDate, addDays } from '../../data/seasons';
import { originBy } from '../../data/travel';
import { startAgency, nextDay, decline, reputation, buyUpgrade, dismissRecap, renameAgency, clientDates } from '../../lib/agency';
import { money } from '../../lib/cost';
import { Pressable, TiltCard, Badge, Counter, Icon, rise, stagger, spring } from '../../components/ui';
import { useFirstTimeTour } from '../../components/Coach';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

export function StarRow({ n, size = 18 }: { n: number; size?: number }) {
  return (
    <span aria-label={`${n} of 5 stars`} style={{ fontSize: size, letterSpacing: 1, whiteSpace: 'nowrap' }}>
      {[1, 2, 3, 4, 5].map((i) => <span key={i} style={{ color: i <= Math.round(n) ? 'var(--sun)' : 'var(--line)' }}>★</span>)}
    </span>
  );
}

export function Family({ c, size = 34 }: { c: Client; size?: number }) {
  return (
    <div style={{ display: 'flex' }}>
      {c.members.slice(0, 6).map((m, i) => (
        <motion.span key={m.id} whileHover={{ y: -6, zIndex: 2 }} title={`${m.name}, ${m.age}`}
          style={{ width: size, height: size, borderRadius: 99, background: m.color, border: '3px solid var(--card)', marginLeft: i ? -size * 0.3 : 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: size * 0.4, position: 'relative' }}>
          {m.name[0]}
        </motion.span>
      ))}
      {c.members.length > 6 && <span className="chip" style={{ marginLeft: 4 }}>+{c.members.length - 6}</span>}
    </div>
  );
}

function Onboarding() {
  const [name, setName] = useState('Magic Map Travel');
  useEffect(() => { dot('excited', "Welcome to your new agency! Clients call in, you talk with them, plan their trip, and they review it."); }, []);
  return (
    <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 28 }}>
      <motion.form initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={spring} className="card"
        onSubmit={(e) => { e.preventDefault(); startAgency(name); useFx.getState().hop(); }}
        style={{ width: 'min(620px, 100%)', padding: 32, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <motion.div animate={{ rotate: [0, -6, 6, 0] }} transition={{ repeat: Infinity, duration: 3 }} style={{ width: 72, height: 72, borderRadius: 24, background: 'var(--sun)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2B3350' }}><Icon name="home" size={38} /></motion.div>
        <p className="eyebrow">Year 1 · Spring</p>
        <h1 style={{ fontSize: 36 }}>Open your travel agency</h1>
        <p className="muted">Start at your kitchen table with $1,500. Talk with clients to learn what each person wants, plan the trip, then see how it went. Great trips earn tips and prestige. Bad ones cost you.</p>
        <ul style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6, fontWeight: 700 }}>
          <li>Clients call on different days. Reply before they give up.</li>
          <li>You only get a few questions per call. Choose wisely.</li>
          <li>Earn commission, buy upgrades and resort partnerships, and grow from Kitchen Table to Legendary.</li>
        </ul>
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span style={{ fontWeight: 800, fontSize: 14 }}>Agency name</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        </label>
        <Pressable type="submit">Open for business<Icon name="next" size={18} /></Pressable>
        <p className="muted" style={{ fontSize: 12 }}>Difficulty is set in Settings. Basic is forgiving; Advanced adds monthly rent and harsher reviews.</p>
      </motion.form>
    </div>
  );
}

function Recap() {
  const a = useSave().agency;
  const r = a.recap!;
  const avg = r.reviews ? r.stars / r.reviews : 0;
  const nextSeason = SEASONS.find((s) => s.start > a.day);
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, zIndex: 110, background: 'rgba(20,20,30,.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 30 }}>
      <motion.div initial={{ scale: 0.8, y: 40 }} animate={{ scale: 1, y: 0 }} transition={spring} className="card" style={{ width: 'min(560px, 100%)', padding: 30, display: 'flex', flexDirection: 'column', gap: 14, textAlign: 'center', alignItems: 'center' }}>
        <p className="eyebrow">Season complete</p>
        <h2 style={{ fontSize: 34 }}>{r.label}</h2>
        <StarRow n={avg} size={30} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, width: '100%' }}>
          {[['Trips reviewed', String(r.reviews)], ['Average rating', r.reviews ? avg.toFixed(1) : '—'], ['Earned', money(r.earned)], ['Prestige', `${r.prestige >= 0 ? '+' : ''}${r.prestige}`], ['Clients missed', String(r.missed)]].map(([k, v], i) => (
            <motion.div key={k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.1 }} style={{ padding: 12, borderRadius: 16, background: 'var(--soft)' }}>
              <p className="muted" style={{ fontSize: 12, fontWeight: 800 }}>{k}</p><p className="display" style={{ fontSize: 24 }}>{v}</p>
            </motion.div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 14 }}>{nextSeason ? `Next up: ${nextSeason.name}.` : 'New featured clients arrive in a future update. Walk-in clients keep coming until then!'}</p>
        <Pressable onClick={() => { dismissRecap(); play('success'); }}>Keep going</Pressable>
      </motion.div>
    </motion.div>
  );
}

export function Agency() {
  const started = useSave().agency.started;
  return started ? <Office /> : <Onboarding />;
}

function Office() {
  const save = useSave();
  const a = save.agency;
  const { go, openTrip, openClient } = useStore();
  const [editing, setEditing] = useState(false);
  useFirstTimeTour('agency');
  useEffect(() => {
    const inbox = a.clients.filter((c) => c.status === 'inbox').length;
    dot(a.funds < 0 ? 'worried' : inbox ? 'curious' : 'sleepy', a.funds < 0 ? "We're in the red. Land some great trips to get back on track!" : inbox ? `${inbox} client${inbox > 1 ? 's' : ''} waiting for a call.` : 'No calls right now. Try the next day.');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tier = prestigeTier(a.prestige);
  const rep = reputation(a);
  const inbox = a.clients.filter((c) => c.status === 'inbox').sort((x, y) => x.deadline.localeCompare(y.deadline));
  const working = a.clients.filter((c) => c.status === 'talking' || c.status === 'planning');
  const week = Array.from({ length: 7 }, (_, i) => addDays(a.day, i));
  const featuredOn = (d: string) => SEASONS.flatMap((s) => s.featured).filter((f) => f.arrived === d);
  const daysLeft = (c: Client) => Math.round((new Date(c.deadline + 'T12:00:00').getTime() - new Date(a.day + 'T12:00:00').getTime()) / 86400000);

  return (
    <motion.div className="scroll" variants={stagger} initial="hidden" animate="show" exit="exit" style={{ height: '100%', padding: '24px 28px 120px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <AnimatePresence>{a.recap && <Recap />}</AnimatePresence>

      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' }}>
        <div style={{ flex: '1 1 300px' }}>
          <p className="eyebrow">{tier.name} · {a.log.label}</p>
          {editing ? (
            <input autoFocus defaultValue={a.name} aria-label="Agency name" onBlur={(e) => { renameAgency(e.target.value); setEditing(false); }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} style={{ fontSize: 26, fontWeight: 800 }} />
          ) : (
            <h1 style={{ fontSize: 36, fontWeight: 700, cursor: 'text' }} title="Click to rename" onClick={() => setEditing(true)}>{a.name}</h1>
          )}
        </div>
        {[
          { label: 'Reputation', node: rep === null ? <span style={{ fontWeight: 800 }}>New agency</span> : <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}><StarRow n={rep} size={20} /><span className="display" style={{ fontSize: 22 }}>{rep.toFixed(1)}</span></span> },
          { label: 'Funds', node: <span className="display" style={{ fontSize: 26, color: a.funds < 0 ? 'var(--coral)' : undefined }}><Counter value={a.funds} format={(n) => money(n)} /></span> },
          { label: tier.next ? `Prestige · ${tier.next - a.prestige} to next tier` : 'Prestige · top tier', node: (
            <div style={{ width: 170 }}>
              <span className="display" style={{ fontSize: 22 }}><Counter value={a.prestige} /></span>
              <div style={{ height: 8, borderRadius: 8, background: 'var(--soft)', overflow: 'hidden', marginTop: 4 }}><motion.div animate={{ width: `${Math.max(3, tier.pct * 100)}%` }} style={{ height: '100%', background: 'var(--primary)' }} /></div>
            </div>
          ) },
        ].map((s) => (
          <motion.div key={s.label} whileHover={{ y: -4 }} className="card" style={{ padding: '12px 18px', borderRadius: 22 }}>
            <p className="muted" style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase' }}>{s.label}</p>
            {s.node}
          </motion.div>
        ))}
      </motion.div>

      <motion.section variants={rise} data-tour="agency-calendar" className="card" style={{ padding: 20, display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'center' }}>
        <div style={{ minWidth: 190 }}>
          <p className="eyebrow">Today</p>
          <AnimatePresence mode="wait">
            <motion.p key={a.day} initial={{ y: 20, opacity: 0, rotateX: -60 }} animate={{ y: 0, opacity: 1, rotateX: 0 }} exit={{ y: -20, opacity: 0 }} className="display" style={{ fontSize: 30 }}>
              {fmtDate(a.day, { weekday: 'short', month: 'short', day: 'numeric' })}
            </motion.p>
          </AnimatePresence>
        </div>
        <div style={{ flex: '1 1 380px', display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
          {week.map((d, i) => {
            const f = featuredOn(d);
            return (
              <motion.div key={d} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.03 }}
                style={{ padding: '8px 4px', borderRadius: 14, textAlign: 'center', background: i === 0 ? 'var(--primary)' : 'var(--soft)', color: i === 0 ? 'var(--on-primary)' : 'var(--ink)' }}>
                <p style={{ fontSize: 11, fontWeight: 800 }}>{fmtDate(d, { weekday: 'short' })}</p>
                <p className="display" style={{ fontSize: 18 }}>{fmtDate(d, { day: 'numeric' })}</p>
                <p style={{ fontSize: 10, fontWeight: 800, minHeight: 14 }}>{f.length ? '★ Client' : d.endsWith('-01') ? 'Rent' : ''}</p>
              </motion.div>
            );
          })}
        </div>
        <Pressable data-tour="agency-next" variant="sun" style={{ padding: '16px 26px' }} sound="none" onClick={() => nextDay()}>
          <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 8, ease: 'linear' }} style={{ display: 'flex' }}><Icon name="sparkle" /></motion.span>Next day
        </Pressable>
      </motion.section>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          {working.length > 0 && (
            <motion.section variants={rise} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={{ fontSize: 22 }}>In progress</h2>
              {working.map((c) => (
                <motion.div key={c.id} layout className="card" style={{ padding: 16, display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                  <Family c={c} />
                  <div style={{ flex: 1, minWidth: 160 }}><p style={{ fontWeight: 800 }}>The {c.family}s</p><p className="muted" style={{ fontSize: 13 }}>{c.status === 'talking' ? 'On the phone' : 'Planning the trip'} · {clientDates(c)}</p></div>
                  <Pressable style={{ padding: '10px 18px', fontSize: 14 }} onClick={() => {
                    if (c.status === 'planning' && c.tripId) { openTrip(c.tripId); openClient(c.id, 'plan-setup'); }
                    else openClient(c.id, 'agency-chat');
                  }}>{c.status === 'planning' ? 'Keep planning' : 'Back to the call'}</Pressable>
                </motion.div>
              ))}
            </motion.section>
          )}

          <motion.section variants={rise} data-tour="agency-inbox" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: 22 }}>Inbox</h2>
            {inbox.length === 0 && <p className="card muted" style={{ padding: 20 }}>No new calls. Hit Next day to see who calls tomorrow.</p>}
            <AnimatePresence mode="popLayout">
              {inbox.map((c) => {
                const left = daysLeft(c);
                return (
                  <motion.div key={c.id} layout initial={{ opacity: 0, x: 60, rotate: 2 }} animate={{ opacity: 1, x: 0, rotate: 0 }} exit={{ opacity: 0, x: -60, scale: 0.9 }} transition={spring}>
                    <TiltCard max={3} style={{ width: '100%', padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                        <Family c={c} />
                        <div style={{ flex: 1, minWidth: 180 }}>
                          <p style={{ fontWeight: 800, fontSize: 17 }}>The {c.family}s {c.featured && <Badge tone="sun">★ Featured</Badge>} {c.vip && <Badge tone="warn">VIP</Badge>} {c.returning && <Badge tone="sun">Returning · {'★'.repeat(c.returning.stars)} last time</Badge>} {c.referredBy && <Badge tone="sky">Sent by the {c.referredBy}s</Badge>}</p>
                          <p className="muted" style={{ fontSize: 13 }}>"{c.hook}"</p>
                        </div>
                        <motion.span animate={left <= 1 ? { scale: [1, 1.08, 1] } : {}} transition={{ repeat: Infinity, duration: 1 }}>
                          <Badge tone={left <= 1 ? 'warn' : 'soft'}>{left <= 0 ? 'Last day to call' : `${left} day${left > 1 ? 's' : ''} to reply`}</Badge>
                        </motion.span>
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <Badge tone="sky">{c.destination === 'uor' ? 'Universal Orlando' : 'Walt Disney World'}</Badge>
                        <Badge>{c.homeCity === 'LOCAL' ? 'Driving in' : `From ${originBy(c.homeCity).city}`}</Badge>
                        <Badge>{clientDates(c)} · {c.nights} nights</Badge>
                        <Badge>{c.members.length} guests</Badge>
                        <Badge tone="ok">{money(c.budget)} budget</Badge>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <Pressable style={{ padding: '10px 20px', fontSize: 14 }} onClick={() => openClient(c.id, 'agency-chat')}><Icon name="users" size={16} />Call them</Pressable>
                        <Pressable variant="ghost" style={{ padding: '10px 16px', fontSize: 14 }} onClick={() => decline(c)}>Pass</Pressable>
                      </div>
                    </TiltCard>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </motion.section>
        </div>

        <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <motion.section variants={rise} className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: 20 }}>Latest reviews</h2>
            {a.reviews.length === 0 && <p className="muted" style={{ fontSize: 14 }}>No reviews yet. Your first client is waiting!</p>}
            {a.reviews.slice(-4).reverse().map((r, i) => (
              <motion.div key={r.clientId} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} style={{ padding: 12, borderRadius: 16, background: 'var(--soft)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><StarRow n={r.stars} size={15} /><span className="muted" style={{ fontSize: 11 }}>{fmtDate(r.day)}</span></div>
                <p style={{ fontSize: 13, fontWeight: 700, marginTop: 4 }}>"{r.quote}"</p>
                <p className="muted" style={{ fontSize: 12 }}>– {r.by}</p>
              </motion.div>
            ))}
          </motion.section>

          <motion.section variants={rise} data-tour="agency-upgrades" className="card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ fontSize: 20 }}>Upgrades</h2>
            {UPGRADES.map((u) => {
              const have = a.upgrades.includes(u.id);
              const afford = a.funds >= u.cost;
              return (
                <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 10, opacity: have ? 0.7 : 1 }}>
                  <div style={{ flex: 1 }}><p style={{ fontWeight: 800, fontSize: 14 }}>{u.name}</p><p className="muted" style={{ fontSize: 12 }}>{u.blurb}</p></div>
                  {have ? <Badge tone="ok">Owned</Badge> : (
                    <Pressable variant={afford ? 'primary' : 'soft'} disabled={!afford} sound="none" style={{ padding: '7px 12px', fontSize: 13 }}
                      onClick={(e) => { if (buyUpgrade(u.id, u.cost)) { useFx.getState().burst(e.clientX, e.clientY); dot('excited', `${u.name}: done!`); } }}>{money(u.cost)}</Pressable>
                  )}
                </div>
              );
            })}
          </motion.section>
          <Pressable variant="ghost" onClick={() => go('rank', 1)}>{tier.blurb}</Pressable>
        </div>
      </div>
    </motion.div>
  );
}
