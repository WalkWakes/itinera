import { AnimatePresence, motion } from 'motion/react';
import { useStore, useTrip, type ScreenId } from '../../state/store';
import { costOf, money } from '../../lib/cost';
import { Counter, Icon, Pressable, spring } from '../../components/ui';
import { fmtDate, addDays } from '../../data/seasons';
import { play } from '../../audio/sound';
import { Setup } from './Setup';
import { Flights } from './Flights';
import { Transport } from './Transport';
import { Hotel } from './Hotel';
import { Tickets } from './Tickets';
import { Review } from './Review';

export const STEPS: { id: ScreenId; label: string; icon: string }[] = [
  { id: 'plan-setup', label: 'Trip', icon: 'users' },
  { id: 'plan-flights', label: 'Flights', icon: 'plane' },
  { id: 'plan-transport', label: 'Getting around', icon: 'car' },
  { id: 'plan-hotel', label: 'Resort', icon: 'bed' },
  { id: 'plan-tickets', label: 'Tickets', icon: 'ticket' },
  { id: 'plan-review', label: 'Review', icon: 'check' },
];

const SEG = [
  { key: 'hotel', label: 'Resort', color: 'var(--sky)' },
  { key: 'tickets', label: 'Tickets', color: 'var(--primary)' },
  { key: 'flights', label: 'Flights', color: 'var(--sun)' },
  { key: 'transport', label: 'Getting around', color: 'var(--coral)' },
] as const;

function BudgetBar() {
  const trip = useTrip()!;
  const c = costOf(trip);
  const budget = trip.budget;
  const max = Math.max(budget ?? 0, c.total, 1);
  const over = budget !== null && c.total > budget;
  return (
    <div id="budget-target" style={{ flex: '1 1 320px', maxWidth: 460 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 14 }}>
        <span>{budget !== null ? 'Budget' : 'Trip total'}</span>
        <span style={{ color: over ? 'var(--coral)' : undefined }}>
          <Counter value={c.total} format={(n) => money(n)} />{budget !== null && <> of {money(budget)}</>}
        </span>
      </div>
      <div style={{ position: 'relative', height: 16, borderRadius: 99, background: 'var(--soft)', marginTop: 6, overflow: 'hidden', display: 'flex' }}>
        {SEG.map((s) => (
          <motion.div key={s.key} title={s.label} animate={{ width: `${(c[s.key] / max) * 100}%` }} transition={{ type: 'spring', stiffness: 120, damping: 18 }} style={{ height: '100%', background: s.color }} />
        ))}
        {budget !== null && over && <motion.div initial={{ opacity: 0 }} animate={{ opacity: [0.2, 0.5, 0.2] }} transition={{ repeat: Infinity, duration: 1.2 }} style={{ position: 'absolute', inset: 0, background: 'var(--coral)' }} />}
      </div>
      <p className="muted" style={{ fontSize: 12, marginTop: 6 }}>
        {budget === null ? 'No budget limit' : over ? `${money(c.total - budget)} over budget` : `${money(budget - c.total)} left for dining and extras`}
      </p>
    </div>
  );
}

export function PlanFlow() {
  const { screen, go, dir } = useStore();
  const trip = useTrip();
  if (!trip) {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Pressable onClick={() => go('home', -1)}>Back home</Pressable>
      </div>
    );
  }
  const idx = STEPS.findIndex((s) => s.id === screen);
  const step = STEPS[idx] ?? STEPS[0];
  const goStep = (i: number) => { if (i < 0 || i >= STEPS.length) return; play('whoosh'); go(STEPS[i].id, i > idx ? 1 : -1); };

  return (
    <div style={{ height: '100%', display: 'flex', flexDirection: 'column', padding: '20px 24px 0', gap: 16 }}>
      <motion.header layoutId="mode-free" className="card" transition={spring}
        style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18, padding: '16px 22px' }}>
        <Pressable variant="soft" aria-label="Back home" style={{ padding: 12 }} onClick={() => go('home', -1)}><Icon name="back" /></Pressable>
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <p className="eyebrow" style={{ color: 'var(--primary-deep)' }}>Free plan · Walt Disney World</p>
          <h1 style={{ fontSize: 26, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{trip.name} · {fmtDate(trip.checkIn)} – {fmtDate(addDays(trip.checkIn, trip.nights), { month: 'short', day: 'numeric', year: 'numeric' })}</h1>
        </div>
        <BudgetBar />
      </motion.header>

      <nav aria-label="Booking steps">
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {STEPS.map((s, i) => {
            const active = s.id === step.id;
            const done = i < idx;
            return (
              <li key={s.id}>
                <motion.button whileHover={{ y: -3 }} whileTap={{ scale: 0.94 }} onMouseEnter={() => play('hover')} onClick={() => goStep(i)}
                  aria-current={active ? 'step' : undefined}
                  style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', borderRadius: 999, fontSize: 14, background: done ? 'var(--ok-bg)' : 'var(--card)', color: active ? 'var(--on-primary)' : done ? 'var(--ok-ink)' : 'var(--ink)', boxShadow: active ? 'none' : '0 4px 0 var(--shadow)' }}>
                  {active && <motion.span layoutId="step-pill" transition={spring} style={{ position: 'absolute', inset: 0, borderRadius: 999, background: 'var(--primary)', boxShadow: '0 4px 0 var(--primary-deep)' }} />}
                  <span style={{ position: 'relative', display: 'flex' }}>{done ? <Icon name="check" size={16} /> : <Icon name={s.icon} size={16} />}</span>
                  <span style={{ position: 'relative' }}>{s.label}</span>
                </motion.button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div style={{ flex: 1, minHeight: 0, position: 'relative' }}>
        <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={step.id} custom={dir}
            initial={{ opacity: 0, x: dir * 60, scale: 0.98 }} animate={{ opacity: 1, x: 0, scale: 1, transition: { type: 'spring', stiffness: 300, damping: 30 } }} exit={{ opacity: 0, x: dir * -40, transition: { duration: 0.15 } }}
            className="scroll" style={{ position: 'absolute', inset: 0, paddingBottom: 130 }}>
            {step.id === 'plan-setup' && <Setup />}
            {step.id === 'plan-flights' && <Flights />}
            {step.id === 'plan-transport' && <Transport />}
            {step.id === 'plan-hotel' && <Hotel />}
            {step.id === 'plan-tickets' && <Tickets />}
            {step.id === 'plan-review' && <Review />}
          </motion.div>
        </AnimatePresence>
      </div>

      {step.id !== 'plan-review' && (
        <motion.div initial={{ y: 80 }} animate={{ y: 0 }} style={{ position: 'absolute', left: 24, bottom: 22, display: 'flex', gap: 10, zIndex: 5 }}>
          {idx > 0 && <Pressable variant="soft" onClick={() => goStep(idx - 1)}><Icon name="back" size={18} />Back</Pressable>}
          <Pressable onClick={() => goStep(idx + 1)}>Next: {STEPS[idx + 1].label}<Icon name="next" size={18} /></Pressable>
        </motion.div>
      )}
    </div>
  );
}
