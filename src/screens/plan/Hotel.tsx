import { useEffect, useMemo, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrip, useSave } from '../../state/store';
import { resortsFor, categoriesFor, RESORT_META, pinsFor, quoteStay, travelMinutes, resortById, type Category, type Resort, type DestId } from '../../data/resorts';
import { roomDiscount } from '../../lib/cost';
import { unlockById } from '../../data/unlocks';
import { agencyCanBook, isSoldOut } from '../../data/agency';
import { rise, stagger, PriceSource, Badge, Pressable, spring, Icon } from '../../components/ui';
import { useFirstTimeTour } from '../../components/Coach';
import { money, roomsNeeded } from '../../lib/cost';
import { useCareer } from '../../lib/career';
import { dot, useFx } from '../../lib/fx';
import { play } from '../../audio/sound';

type Filter = 'All' | Category;
type SortKey = string;
const PARK_SHORT: Record<string, string> = { mk: 'MK', epcot: 'EPCOT', dhs: 'DHS', ak: 'AK', usf: 'Studios', ioa: 'Islands', epic: 'Epic', vb: 'Volcano Bay' };
const PARK_KEYS_BY: Record<DestId, string[]> = { wdw: ['mk', 'epcot', 'dhs', 'ak'], uor: ['usf', 'ioa', 'epic', 'vb'] };
const sortsFor = (dest: DestId) => [
  { id: 'price', label: 'Lowest price' }, { id: 'size', label: 'Biggest rooms' }, { id: 'theming', label: 'Best theming' },
  { id: 'pool', label: 'Best pool' }, { id: 'dining', label: 'Best dining' },
  ...PARK_KEYS_BY[dest].map((p) => ({ id: p, label: `Closest to ${pinsFor(dest)[p].name}` })),
];
const TRANSPORTS_BY: Record<DestId, string[]> = { wdw: ['Monorail', 'Skyliner', 'Boat', 'Walk'], uor: ['Walk', 'Water taxi', 'Walk to Epic'] };
export const CAT_COLOR: Record<Category, string> = {
  Value: '#F6C945', Moderate: '#4FB3BF', Deluxe: '#EE7D6B', 'Deluxe Villa': '#B9A6E0', Campground: '#7C8A3E', Partner: '#5E6B8C', 'Disney Springs Area': '#8FB78A',
  'Value Inn': '#F6C945', 'Prime Value': '#4FB3BF', Preferred: '#8FB78A', 'Signature Collection': '#EE7D6B',
};

function Dots({ n, color = 'var(--primary)' }: { n: number; color?: string }) {
  return (
    <span style={{ display: 'inline-flex', gap: 3 }} aria-label={`${n} of 5`}>
      {[1, 2, 3, 4, 5].map((i) => <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.03 }} style={{ width: 9, height: 9, borderRadius: 3, background: i <= n ? color : 'var(--line)' }} />)}
    </span>
  );
}

/** Itinera's own stylized property map. */
function ResortMap({ dest, list, hover, setHover, onPick, selectedId }: { dest: DestId; list: Resort[]; hover: string | null; setHover: (id: string | null) => void; onPick: (id: string) => void; selectedId: string | null }) {
  const visible = new Set(list.map((r) => r.id));
  const pins = pinsFor(dest);
  const hovered = hover ? resortById(hover) : null;
  return (
    <div data-tour="resort-map" className="card" style={{ padding: 14, position: 'relative' }}>
      <svg viewBox="0 0 100 100" style={{ width: '100%', display: 'block', borderRadius: 18, background: 'color-mix(in srgb, var(--primary) 12%, var(--card))' }} role="img" aria-label="Map of Walt Disney World resorts and parks">
        {dest === 'wdw' ? (
          <>
            <path d="M8 22 Q14 14 24 20 Q30 26 26 34 Q20 42 12 38 Q4 32 8 22Z" fill="color-mix(in srgb, var(--sky) 45%, var(--card))" />
            <path d="M30 6 Q42 4 46 12 Q46 20 38 22 Q30 20 30 6Z" fill="color-mix(in srgb, var(--sky) 45%, var(--card))" />
            <path d="M50 42 Q58 40 60 48 Q58 56 52 55 Q47 50 50 42Z" fill="color-mix(in srgb, var(--sky) 40%, var(--card))" />
            <path d="M70 28 Q84 26 86 36 Q80 44 72 40 Q66 34 70 28Z" fill="color-mix(in srgb, var(--sky) 35%, var(--card))" />
            <g stroke="var(--line)" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeDasharray="0.1 2.6">
              <path d="M22 16 Q40 30 62 46" /><path d="M62 46 L52 66" /><path d="M52 66 Q30 70 14 66" /><path d="M62 46 Q74 40 82 40" /><path d="M14 66 L22 88" />
            </g>
          </>
        ) : (
          <>
            <path d="M8 34 Q20 20 40 30 Q58 40 66 52 Q60 58 48 50 Q34 42 20 44 Q10 44 8 34Z" fill="color-mix(in srgb, var(--sky) 42%, var(--card))" />
            <path d="M44 14 Q54 10 58 20 Q54 28 46 26 Q40 20 44 14Z" fill="color-mix(in srgb, var(--sky) 38%, var(--card))" />
            <path d="M60 80 Q72 74 84 82 Q86 94 72 96 Q58 94 60 80Z" fill="color-mix(in srgb, var(--sun) 28%, var(--card))" />
            <g stroke="var(--line)" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeDasharray="0.1 2.6">
              <path d="M22 42 Q38 36 46 22" /><path d="M38 36 L34 70" /><path d="M34 70 Q52 80 70 92" /><path d="M46 22 Q60 30 66 46" />
            </g>
          </>
        )}
        {Object.entries(pins).map(([k, p]) => (
          <g key={k}>
            <motion.circle cx={p.x} cy={p.y} r={4.4} fill={p.color} stroke="var(--card)" strokeWidth={1.2} animate={{ r: [4.4, 5, 4.4] }} transition={{ repeat: Infinity, duration: 2.6 }} />
            
          </g>
        ))}
        {resortsFor(dest).map((r) => {
          const m = RESORT_META[r.id];
          if (!m) return null;
          const on = visible.has(r.id);
          const hot = hover === r.id || selectedId === r.id;
          return (
            <motion.g key={r.id} style={{ cursor: on ? 'pointer' : 'default', transformOrigin: 'center', transformBox: 'fill-box' }} onMouseEnter={() => { if (on) { setHover(r.id); play('hover'); } }} onMouseLeave={() => setHover(null)} onClick={() => on && onPick(r.id)}
              animate={{ opacity: on ? 1 : 0.18, scale: hot ? 1.6 : 1 }} transition={spring}>
              <circle cx={m.x} cy={m.y} r={2.2} fill={CAT_COLOR[r.category]} stroke={selectedId === r.id ? 'var(--ink)' : 'var(--card)'} strokeWidth={selectedId === r.id ? 1 : 0.7} />
            </motion.g>
          );
        })}
        {Object.entries(pins).map(([k, p]) => (
          <text key={k} x={p.x} y={p.y + 8.6} textAnchor="middle" fontSize="3.1" fontWeight="800" fill="var(--ink)" fontFamily="Nunito" stroke="var(--card)" strokeWidth="1.1" paintOrder="stroke" style={{ pointerEvents: 'none' }}>{p.name}</text>
        ))}
      </svg>
      <AnimatePresence>
        {hovered && (
          <motion.div key={hovered.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ position: 'absolute', left: 24, right: 24, bottom: 22, padding: '8px 12px', borderRadius: 14, background: 'var(--ink)', color: 'var(--bg)', fontSize: 13, fontWeight: 800, pointerEvents: 'none' }}>
            {hovered.name.replace("Disney's ", '')} · {hovered.category}
          </motion.div>
        )}
      </AnimatePresence>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
        {categoriesFor(dest).map((c) => <span key={c} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 800 }}><span style={{ width: 9, height: 9, borderRadius: 9, background: CAT_COLOR[c] }} />{c}</span>)}
      </div>
    </div>
  );
}

function CompareSheet({ ids, close, checkIn, nights, dest }: { ids: string[]; close: () => void; checkIn: string; nights: number; dest: DestId }) {
  const rs = ids.map((id) => resortById(id)!).filter(Boolean);
  const PARK_KEYS = PARK_KEYS_BY[dest];
  const rows: { label: string; get: (r: Resort) => number; fmt: (n: number) => string; best: 'min' | 'max' }[] = [
    { label: 'Avg per night', get: (r) => quoteStay(r, r.rooms[0], checkIn, nights).avg, fmt: (n) => money(n), best: 'min' },
    { label: 'Room size', get: (r) => RESORT_META[r.id]?.sqft ?? 0, fmt: (n) => (n ? `${n} sq ft` : 'Campsite'), best: 'max' },
    { label: 'Theming', get: (r) => RESORT_META[r.id]?.theming ?? 0, fmt: (n) => `${n}/5`, best: 'max' },
    { label: 'Pool', get: (r) => RESORT_META[r.id]?.pool ?? 0, fmt: (n) => `${n}/5`, best: 'max' },
    { label: 'Dining', get: (r) => RESORT_META[r.id]?.dining ?? 0, fmt: (n) => `${n}/5`, best: 'max' },
    ...PARK_KEYS.map((p) => ({ label: `To ${PARK_SHORT[p]}`, get: (r: Resort) => travelMinutes(r, p), fmt: (n: number) => `${n} min`, best: 'min' as const })),
    { label: 'Parking / night', get: (r) => r.parking, fmt: (n) => money(n), best: 'min' },
  ];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close} style={{ position: 'fixed', inset: 0, zIndex: 110, background: 'rgba(20,20,30,.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 30 }}>
      <motion.div role="dialog" aria-label="Compare resorts" initial={{ y: 60, scale: 0.92 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, scale: 0.95 }} transition={spring} onClick={(e) => e.stopPropagation()}
        className="card scroll" style={{ width: 'min(980px, 100%)', maxHeight: '90%', padding: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 26 }}>Compare resorts</h2>
          <Pressable variant="soft" onClick={close}>Close</Pressable>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: `150px repeat(${rs.length}, minmax(0, 1fr))`, gap: 8, alignItems: 'center' }}>
          <span />
          {rs.map((r) => (
            <div key={r.id} style={{ borderRadius: 16, overflow: 'hidden', background: 'var(--soft)' }}>
              <div style={{ height: 8, background: r.hue }} />
              <p style={{ fontWeight: 800, padding: '8px 10px 2px', fontSize: 15, lineHeight: 1.2 }}>{r.name.replace("Disney's ", '')}</p>
              <p className="muted" style={{ fontSize: 12, padding: '0 10px 8px' }}>{r.category} · {r.transport.join(', ')}</p>
            </div>
          ))}
          {rows.map((row, ri) => {
            const vals = rs.map(row.get);
            const target = row.best === 'min' ? Math.min(...vals) : Math.max(...vals);
            const max = Math.max(...vals, 1);
            return [
              <span key={row.label} style={{ fontWeight: 800, fontSize: 14 }}>{row.label}</span>,
              ...rs.map((r, i) => {
                const v = vals[i];
                const win = v === target && rs.length > 1;
                return (
                  <div key={r.id + row.label} style={{ padding: '8px 10px', borderRadius: 12, background: win ? 'var(--ok-bg)' : 'transparent' }}>
                    <p style={{ fontWeight: 800, fontSize: 14, color: win ? 'var(--ok-ink)' : undefined }}>{row.fmt(v)}{win && ' ★'}</p>
                    <div style={{ height: 6, borderRadius: 6, background: 'var(--line)', marginTop: 4, overflow: 'hidden' }}>
                      <motion.div initial={{ width: 0 }} animate={{ width: `${(v / max) * 100}%` }} transition={{ delay: ri * 0.04, ...spring }} style={{ height: '100%', background: r.hue }} />
                    </div>
                  </div>
                );
              }),
            ];
          })}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Hotel() {
  const trip = useTrip()!;
  const update = useStore((s) => s.updateTrip);
  const go = useStore((s) => s.go);
  const save = useSave();
  const { career, has } = useCareer();
  const advanced = useStore((s) => s.settings.difficulty === 'advanced');
  const [filter, setFilter] = useState<Filter>('All');
  const [modes, setModes] = useState<string[]>([]);
  const [sort, setSort] = useState<SortKey>('price');
  const [openId, setOpenId] = useState<string | null>(trip.resortId);
  const [hover, setHover] = useState<string | null>(null);
  const [compare, setCompare] = useState<string[]>([]);
  const [showCompare, setShowCompare] = useState(false);
  const people = trip.guests.length;
  const dest = trip.destination;
  const PARK_KEYS = PARK_KEYS_BY[dest];
  const pins = pinsFor(dest);
  const RESORTS = resortsFor(dest);
  const CATEGORIES = categoriesFor(dest);
  const SORTS = sortsFor(dest);
  const TRANSPORTS = TRANSPORTS_BY[dest];
  useFirstTimeTour('resorts');

  const list = useMemo(() => {
    const rows = RESORTS.filter((r) => (filter === 'All' || r.category === filter) && modes.every((m) => r.transport.includes(m)));
    const q = (r: Resort) => quoteStay(r, r.rooms[0], trip.checkIn, trip.nights).avg;
    const m = (r: Resort) => RESORT_META[r.id];
    const key: Record<string, (r: Resort) => number> = {
      price: q, size: (r) => -(m(r)?.sqft ?? 0), theming: (r) => -(m(r)?.theming ?? 0) * 1000 + q(r) / 100, pool: (r) => -(m(r)?.pool ?? 0) * 1000 + q(r) / 100,
      dining: (r) => -(m(r)?.dining ?? 0) * 1000 + q(r) / 100,
    };
    const k = key[sort] ?? ((r: Resort) => travelMinutes(r, sort));
    return rows.sort((a, b) => k(a) - k(b));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, modes, sort, trip.checkIn, trip.nights, dest]);

  useEffect(() => { dot('happy', dest === 'uor' ? `${RESORTS.length} Universal hotels. The big three on CityWalk include free Express Unlimited!` : `${RESORTS.length} places to stay. Hover the map, or compare a few side by side!`); }, [dest]);

  const pickRoom = (r: Resort, roomId: string, total: number, e: MouseEvent) => {
    const fx = useFx.getState();
    if (trip.resortId === r.id && trip.roomId === roomId) {
      update({ resortId: null, roomId: null });
      fx.fly(e.clientX, e.clientY, `− ${money(total)}`, 'var(--muted)');
      play('whoosh');
      dot('curious', 'Room removed. Take your time!');
      return;
    }
    update({ resortId: r.id, roomId });
    fx.fly(e.clientX, e.clientY, `+ ${money(total)}`, r.hue);
    play('stamp'); fx.hop();
    const room = r.rooms.find((x) => x.id === roomId)!;
    const n = roomsNeeded(people, room.sleeps);
    dot(n > 1 ? 'worried' : 'excited', n > 1 ? `${room.name} sleeps ${room.sleeps}, so your party of ${people} needs ${n} rooms.` : `Booked ${room.name}! Great pick.`);
  };

  const toggleCompare = (id: string) => {
    play('pop');
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? [...c.slice(1), id] : [...c, id]));
  };

  const scrollTo = (id: string) => {
    setOpenId(id);
    setTimeout(() => document.getElementById(`resort-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  };

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <h2 style={{ fontSize: 26, marginRight: 8 }}>Pick a resort</h2>
        {(['All', ...CATEGORIES] as Filter[]).map((c) => (
          <button key={c} onMouseEnter={() => play('hover')} onClick={() => { play('tap'); setFilter(c); }}
            style={{ position: 'relative', padding: '7px 13px', borderRadius: 999, fontSize: 13, background: 'var(--card)', color: filter === c ? 'var(--bg)' : 'var(--ink)' }}>
            {filter === c && <motion.span layoutId="hotel-filter" transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'var(--ink)' }} />}
            <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 6 }}>{c !== 'All' && <span style={{ width: 8, height: 8, borderRadius: 8, background: CAT_COLOR[c as Category] }} />}{c}</span>
          </button>
        ))}
      </motion.div>
      <motion.div variants={rise} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <span className="eyebrow">Must have</span>
        {TRANSPORTS.map((m) => {
          const on = modes.includes(m);
          return (
            <motion.button key={m} whileTap={{ scale: 0.92 }} onClick={() => { play(on ? 'tap' : 'pop'); setModes(on ? modes.filter((x) => x !== m) : [...modes, m]); }} aria-pressed={on}
              className="chip" style={{ background: on ? 'var(--sky)' : 'var(--card)', color: on ? '#fff' : 'var(--ink)' }}>{m}</motion.button>
          );
        })}
        <span style={{ flex: 1 }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 800, fontSize: 13 }}>Sort
          <select value={sort} onChange={(e) => { play('tap'); setSort(e.target.value as SortKey); }} style={{ padding: '8px 12px', fontSize: 14 }}>
            {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </label>
      </motion.div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, alignItems: 'flex-start' }}>
        <motion.div variants={rise} style={{ flex: '1 1 340px', maxWidth: 440, position: 'sticky', top: 0 }}>
          <ResortMap dest={dest} list={list} hover={hover} setHover={setHover} onPick={(id) => { play('pop'); scrollTo(id); }} selectedId={trip.resortId} />
        </motion.div>

        <motion.div data-tour="resort-list" layout style={{ flex: '999 1 480px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {list.length === 0 && <p className="card" style={{ padding: 20 }}>No resorts match those filters.</p>}
          <AnimatePresence mode="popLayout">
            {list.map((r, i) => {
              const m = RESORT_META[r.id];
              const disc = roomDiscount(trip, r);
              const q = quoteStay(r, r.rooms[0], trip.checkIn, trip.nights, disc.pct);
              const forClient = trip.kind === 'client';
              const unlocked = forClient ? agencyCanBook(r.category, save.agency.upgrades) : has(`resort:${r.id}`);
              const sel = trip.resortId === r.id;
              const sold = forClient && !sel && isSoldOut(r, trip.checkIn, trip.nights, advanced);
              const isOpen = openId === r.id && unlocked && !sold;
              const inCompare = compare.includes(r.id);
              const hot = hover === r.id;
              return (
                <motion.article key={r.id} id={`resort-${r.id}`} layout initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0, scale: hot ? 1.01 : 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={spring}
                  onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)}
                  className="card" style={{ overflow: 'hidden', boxShadow: sel ? '0 0 0 4px var(--primary), 0 8px 0 4px var(--primary-deep)' : hot ? `0 0 0 3px ${CAT_COLOR[r.category]}, 0 6px 0 3px var(--shadow)` : undefined }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                    <div style={{ width: 10, background: CAT_COLOR[r.category] }} />
                    <div style={{ flex: '1 1 260px', padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p className="eyebrow" style={{ color: 'var(--muted)' }}>{r.category}{r.category.startsWith(r.area) ? '' : ` · ${r.area} area`}</p>
                          <h3 style={{ fontSize: 19, lineHeight: 1.2 }}>{r.name.replace("Disney's ", '')}</h3>
                          <p className="muted" style={{ fontSize: 13 }}>{r.vibe}</p>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <p className="display" style={{ fontSize: 24 }}>{money(q.avg)}<span className="muted" style={{ fontSize: 12 }}>/night</span></p>
                          <PriceSource kind={r.source} />
                          {disc.pct > 0 && <div style={{ marginTop: 4 }}><Badge tone="ok">{Math.round(disc.pct * 100)}% off · {disc.label}</Badge></div>}
                        </div>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 8 }}>
                        {[
                          ['Room', <span key="v" style={{ fontSize: 13 }}>{m?.sqft ? `${m.sqft} sq ft` : 'Campsite'}</span>],
                          ['Theming', <Dots key="v" n={m?.theming ?? 0} color={CAT_COLOR[r.category]} />],
                          ['Pool', <Dots key="v" n={m?.pool ?? 0} color="var(--sky)" />],
                          ['Dining', <Dots key="v" n={m?.dining ?? 0} color="var(--coral)" />],
                        ].map(([label, val]) => (
                          <div key={label as string} style={{ padding: '6px 10px', borderRadius: 12, background: 'var(--soft)', display: 'flex', flexDirection: 'column', gap: 3 }}>
                            <span className="muted" style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase' }}>{label}</span>
                            <span style={{ fontWeight: 800 }}>{val}</span>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {PARK_KEYS.map((p) => {
                          const min = travelMinutes(r, p);
                          return <span key={p} className="chip" title={`About ${min} minutes to ${pins[p].name}`} style={{ fontSize: 12, padding: '4px 9px', background: min <= 12 ? 'var(--ok-bg)' : 'var(--soft)', color: min <= 12 ? 'var(--ok-ink)' : 'var(--ink)' }}><span style={{ width: 7, height: 7, borderRadius: 7, background: pins[p].color }} />{PARK_SHORT[p]} {min}m</span>;
                        })}
                        {r.transport.map((t) => <Badge key={t} tone="sky">{t}</Badge>)}
                      </div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        {sold ? (
                          <motion.span initial={{ rotate: -8, scale: 1.4, opacity: 0 }} animate={{ rotate: -4, scale: 1, opacity: 1 }} transition={spring}
                            title="Busy dates fill up. Try another resort, or different dates next time."
                            style={{ border: '2.5px solid var(--coral)', color: 'var(--coral)', borderRadius: 10, padding: '4px 10px', fontSize: 12, fontWeight: 800, letterSpacing: '.08em' }}>SOLD OUT THESE DATES</motion.span>
                        ) : unlocked ? (
                          <Pressable variant={isOpen ? 'dark' : 'primary'} style={{ padding: '9px 16px', fontSize: 14 }} onClick={() => setOpenId(isOpen ? null : r.id)}>{isOpen ? 'Hide rooms' : sel ? 'Change room' : 'See rooms'}</Pressable>
                        ) : (
                          <Pressable variant="sun" style={{ padding: '9px 16px', fontSize: 14 }} onClick={() => go(forClient ? 'agency' : 'shop', 1)}>{forClient ? `Needs a ${r.category === 'Partner' ? 'partner hotel' : r.category} partnership` : `Locked · ${unlockById(`resort:${r.id}`)?.cost} pts in shop`}</Pressable>
                        )}
                        <motion.button data-tour={i === 0 ? 'resort-compare' : undefined} whileTap={{ scale: 0.9 }} onClick={() => toggleCompare(r.id)} aria-pressed={inCompare}
                          className="chip" style={{ background: inCompare ? 'var(--ink)' : 'var(--soft)', color: inCompare ? 'var(--bg)' : 'var(--ink)' }}>
                          {inCompare ? <Icon name="check" size={14} /> : <Icon name="plus" size={14} />}Compare
                        </motion.button>
                        {sel && <Badge tone="ok">Booked</Badge>}
                        {career && !unlocked && <span className="muted" style={{ fontSize: 12 }}>{save.points} pts available</span>}
                      </div>
                    </div>
                  </div>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                        <div style={{ padding: '0 18px 16px 28px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {r.perks.length > 0 && <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{r.perks.map((p) => <Badge key={p} tone="ok">{p}</Badge>)}<Badge>Parking {money(r.parking)}/night</Badge>{r.resortFee > 0 && <Badge tone="warn">Resort fee {money(r.resortFee)}/night</Badge>}</div>}
                          {r.rooms.map((rm, ri) => {
                            const rq = quoteStay(r, rm, trip.checkIn, trip.nights, disc.pct);
                            const n = roomsNeeded(people, rm.sleeps);
                            const roomSel = sel && trip.roomId === rm.id;
                            return (
                              <motion.button key={rm.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: ri * 0.05 }} whileHover={{ x: 6 }} whileTap={{ scale: 0.98 }} aria-pressed={roomSel}
                                onMouseEnter={() => play('hover')} onClick={(e) => pickRoom(r, rm.id, rq.total * n, e)}
                                style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 16px', borderRadius: 18, textAlign: 'left', background: roomSel ? 'var(--primary)' : 'var(--soft)', color: roomSel ? 'var(--on-primary)' : 'var(--ink)' }}>
                                <span style={{ flex: 1 }}>
                                  <span style={{ display: 'block', fontWeight: 800 }}>{rm.name}</span>
                                  <span style={{ display: 'block', fontSize: 12, opacity: 0.8 }}>Sleeps {rm.sleeps}{n > 1 ? ` · ${n} rooms needed` : ''} · avg {money(rq.avg)}/night{roomSel ? ' · click again to remove' : ''}</span>
                                </span>
                                <span style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 28 }} aria-hidden>
                                  {rq.nightly.map((v, k) => <motion.span key={k} initial={{ height: 0 }} animate={{ height: 6 + (v / Math.max(...rq.nightly)) * 22 }} transition={{ delay: k * 0.03 }} style={{ width: 5, borderRadius: 3, background: roomSel ? 'var(--on-primary)' : 'var(--sky)', opacity: 0.8 }} />)}
                                </span>
                                <span style={{ textAlign: 'right' }}>
                                  <span className="display" style={{ display: 'block', fontSize: 20 }}>{money(rq.total * n)}</span>
                                  <span style={{ fontSize: 11, opacity: 0.8 }}>{trip.nights} nights, incl. tax</span>
                                </span>
                              </motion.button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </div>

      <AnimatePresence>
        {compare.length > 0 && (
          <motion.div initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }} transition={spring}
            className="card" style={{ position: 'fixed', left: '50%', bottom: 22, translateX: '-50%', zIndex: 60, padding: '10px 12px 10px 18px', display: 'flex', alignItems: 'center', gap: 10, borderRadius: 999, boxShadow: '0 6px 0 var(--shadow), 0 16px 40px rgba(0,0,0,.18)' }}>
            <span style={{ fontWeight: 800, fontSize: 14 }}>Compare</span>
            <AnimatePresence>
              {compare.map((id) => {
                const r = resortById(id)!;
                return (
                  <motion.button key={id} layout initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} onClick={() => toggleCompare(id)} className="chip" style={{ background: 'var(--soft)', whiteSpace: 'nowrap' }} aria-label={`Remove ${r.name} from compare`}>
                    <span style={{ width: 9, height: 9, borderRadius: 9, background: CAT_COLOR[r.category] }} />{r.name.replace("Disney's ", '').split(' ').slice(0, 2).join(' ')} ×
                  </motion.button>
                );
              })}
            </AnimatePresence>
            <Pressable style={{ padding: '10px 18px', fontSize: 14, whiteSpace: 'nowrap' }} disabled={compare.length < 2} onClick={() => setShowCompare(true)}>Compare {compare.length}</Pressable>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>{showCompare && <CompareSheet ids={compare} dest={dest} close={() => setShowCompare(false)} checkIn={trip.checkIn} nights={trip.nights} />}</AnimatePresence>
    </motion.div>
  );
}
