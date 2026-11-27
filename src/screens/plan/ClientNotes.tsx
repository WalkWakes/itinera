import { motion } from 'motion/react';
import { useTrip, useSave } from '../../state/store';
import { WANTS } from '../../data/agency';
import { wantScore } from '../../lib/agency';
import { Icon } from '../../components/ui';

/** Pinned notes from the client call, with a live check on what the current plan covers. */
export function ClientNotes() {
  const trip = useTrip()!;
  const c = useSave().agency.clients.find((x) => x.id === trip.clientId);
  if (!c) return null;
  return (
    <motion.div data-tour="client-notes" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
      <span className="eyebrow" style={{ marginRight: 4 }}>Client notes</span>
      {c.members.map((m) => {
        const known = m.wants.filter((w) => c.revealed.includes(`${m.id}:${w.id}`));
        const hidden = m.wants.length - known.length;
        return (
          <span key={m.id} className="chip" style={{ background: 'var(--card)', boxShadow: '0 3px 0 var(--shadow)', gap: 6 }}>
            <span style={{ width: 18, height: 18, borderRadius: 99, background: m.color, color: '#fff', fontSize: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{m.name[0]}</span>
            {m.name}:
            {known.map((w) => {
              const ok = wantScore(trip, c, w.id) >= 0.6;
              return (
                <motion.span key={w.id} layout animate={ok ? { scale: [1, 1.15, 1] } : {}} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, padding: '2px 8px', borderRadius: 99, background: ok ? 'var(--ok-bg)' : 'var(--soft)', color: ok ? 'var(--ok-ink)' : 'var(--ink)', fontSize: 12 }}>
                  {ok && <Icon name="check" size={11} />}{w.w === 2 ? 'Must: ' : ''}{WANTS[w.id].label}
                </motion.span>
              );
            })}
            {hidden > 0 && <span style={{ padding: '2px 8px', borderRadius: 99, background: 'var(--soft)', fontSize: 12, opacity: 0.6 }}>{hidden} unknown</span>}
          </span>
        );
      })}
    </motion.div>
  );
}
