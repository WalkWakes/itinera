import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrip } from '../../state/store';
import { RESORTS, CATEGORIES, quoteStay, resortById, type Category } from '../../data/resorts';
import { fmtDate, nightsList } from '../../data/seasons';
import { rise, stagger, TiltCard, PriceSource, Badge, Pressable, spring, Icon } from '../../components/ui';
import { money, roomsNeeded } from '../../lib/cost';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

type Filter = 'All' | Category;

export function Hotel() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const [filter, setFilter] = useState<Filter>('All');
  const [sort, setSort] = useState<'price' | 'name'>('price');
  const [openId, setOpenId] = useState<string | null>(trip.resortId);
  const people = trip.guests.length;

  const list = useMemo(() => {
    const rows = RESORTS.filter((r) => filter === 'All' || r.category === filter).map((r) => ({ r, q: quoteStay(r, r.rooms[0], trip.checkIn, trip.nights) }));
    return rows.sort((a, b) => (sort === 'price' ? a.q.avg - b.q.avg : a.r.name.localeCompare(b.r.name)));
  }, [filter, sort, trip.checkIn, trip.nights]);

  useEffect(() => { dot('happy', `${RESORTS.length} places to stay. Monorail and Skyliner resorts make park days easier!`); }, []);

  const open = resortById(openId);

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <h2 style={{ fontSize: 26, marginRight: 10 }}>Pick a resort</h2>
        {(['All', ...CATEGORIES] as Filter[]).map((c) => (
          <button key={c} onMouseEnter={() => play('hover')} onClick={() => { play('tap'); setFilter(c); }}
            style={{ position: 'relative', padding: '8px 14px', borderRadius: 999, fontSize: 13, background: 'var(--card)', color: filter === c ? 'var(--bg)' : 'var(--ink)' }}>
            {filter === c && <motion.span layoutId="hotel-filter" transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'var(--ink)' }} />}
            <span style={{ position: 'relative' }}>{c}</span>
          </button>
        ))}
        <span style={{ flex: 1 }} />
        <button className="chip" onClick={() => { play('tap'); setSort(sort === 'price' ? 'name' : 'price'); }}>Sort: {sort === 'price' ? 'Price' : 'Name'}</button>
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.section key={open.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring}
            className="card" style={{ overflow: 'hidden' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap' }}>
              <motion.div layoutId={`resort-art-${open.id}`} style={{ flex: '0 0 220px', minHeight: 220, background: open.hue, position: 'relative', overflow: 'hidden' }}>
                <motion.div animate={{ y: [0, -10, 0] }} transition={{ repeat: Infinity, duration: 4 }} style={{ position: 'absolute', left: 30, top: 40, width: 90, height: 90, borderRadius: 99, background: 'rgba(255,255,255,.35)' }} />
                <motion.div animate={{ y: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 5 }} style={{ position: 'absolute', right: 20, bottom: 30, width: 60, height: 60, borderRadius: 20, background: 'rgba(255,255,255,.25)', rotate: 15 }} />
              </motion.div>
              <div style={{ flex: '1 1 360px', padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <div>
                    <p className="eyebrow">{open.category} · {open.area} area</p>
                    <h3 style={{ fontSize: 24 }}>{open.name}</h3>
                    <p className="muted" style={{ fontSize: 14 }}>{open.vibe}</p>
                  </div>
                  <Pressable variant="soft" aria-label="Close resort details" style={{ padding: 10, alignSelf: 'flex-start' }} onClick={() => setOpenId(null)}><Icon name="back" size={18} /></Pressable>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {open.transport.map((t) => <Badge key={t} tone="sky">{t}</Badge>)}
                  {open.perks.map((p) => <Badge key={p} tone="ok">{p}</Badge>)}
                  <Badge>Parking {money(open.parking)}/night</Badge>
                  {open.resortFee > 0 && <Badge tone="warn">Resort fee {money(open.resortFee)}/night</Badge>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {open.rooms.map((rm) => {
                    const q = quoteStay(open, rm, trip.checkIn, trip.nights);
                    const n = roomsNeeded(people, rm.sleeps);
                    const sel = trip.resortId === open.id && trip.roomId === rm.id;
                    return (
                      <motion.button key={rm.id} layout whileHover={{ x: 6 }} whileTap={{ scale: 0.98 }} aria-pressed={sel}
                        onMouseEnter={() => play('hover')}
                        onClick={(e) => {
                          update({ resortId: open.id, roomId: rm.id });
                          useFx.getState().fly(e.clientX, e.clientY, `+ ${money(q.total * n)}`, open.hue);
                          play('stamp'); useFx.getState().hop();
                          dot(n > 1 ? 'worried' : 'excited', n > 1 ? `${rm.name} sleeps ${rm.sleeps}, so your party of ${people} needs ${n} rooms.` : `Booked ${rm.name}! Great pick.`);
                        }}
                        style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderRadius: 18, textAlign: 'left', background: sel ? 'var(--primary)' : 'var(--soft)', color: sel ? 'var(--on-primary)' : 'var(--ink)' }}>
                        <span style={{ flex: 1 }}>
                          <span style={{ display: 'block', fontWeight: 800 }}>{rm.name}</span>
                          <span style={{ display: 'block', fontSize: 12, opacity: 0.8 }}>Sleeps {rm.sleeps}{n > 1 ? ` · ${n} rooms needed` : ''} · avg {money(q.avg)}/night</span>
                        </span>
                        <span style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 28 }} aria-hidden>
                          {q.nightly.map((v, i) => <motion.span key={i} initial={{ height: 0 }} animate={{ height: 6 + (v / Math.max(...q.nightly)) * 22 }} transition={{ delay: i * 0.03 }} style={{ width: 5, borderRadius: 3, background: sel ? 'var(--on-primary)' : 'var(--sky)', opacity: 0.8 }} />)}
                        </span>
                        <span style={{ textAlign: 'right' }}>
                          <span className="display" style={{ display: 'block', fontSize: 20 }}>{money(q.total * n)}</span>
                          <span style={{ fontSize: 11, opacity: 0.8 }}>incl. tax{q.fees ? ' & fees' : ''}</span>
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
                <p className="muted" style={{ fontSize: 12 }}>Nights {fmtDate(trip.checkIn)} – {fmtDate(nightsList(trip.checkIn, trip.nights).at(-1)!)} · bars show each night's rate · <PriceSource kind={open.source} /></p>
              </div>
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.div layout style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
        <AnimatePresence mode="popLayout">
          {list.map(({ r, q }) => (
            <motion.div key={r.id} layout initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={spring}>
              <TiltCard selected={trip.resortId === r.id} ariaLabel={`${r.name}, from ${money(q.avg)} per night`}
                onClick={() => { setOpenId(r.id); play('pop'); document.querySelector('.scroll')?.scrollTo({ top: 0, behavior: 'smooth' }); }}
                style={{ width: '100%', padding: 0 }}>
                <motion.div layoutId={`resort-art-${r.id}`} style={{ height: 90, background: r.hue, display: 'flex', alignItems: 'flex-end', padding: 10 }}>
                  <span className="chip" style={{ background: 'var(--card)', fontSize: 11 }}>{r.category.toUpperCase()}</span>
                </motion.div>
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <p style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.2 }}>{r.name.replace("Disney's ", '')}</p>
                  <p className="muted" style={{ fontSize: 12 }}>{r.transport.join(' · ')}</p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 6 }}>
                    <p className="display" style={{ fontSize: 22 }}>{money(q.avg)}<span className="muted" style={{ fontSize: 13 }}> /night</span></p>
                    <PriceSource kind={r.source} />
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
