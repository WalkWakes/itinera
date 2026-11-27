import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useSave, useStore } from '../../state/store';
import { QUESTIONS, WANTS, STORIES, TEMPER, LENS, type QuestionId } from '../../data/agency';
import { originBy } from '../../data/travel';
import { ask, decline, startPlanning, maxQuestions, questionText, clientDates, knows } from '../../lib/agency';
import { money } from '../../lib/cost';
import { Pressable, Badge, Icon, spring } from '../../components/ui';
import { Family } from './Agency';
import { dot } from '../../lib/fx';
import { play } from '../../audio/sound';

function Bubble({ me, children, color, delay = 0 }: { me?: boolean; children: React.ReactNode; color?: string; delay?: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14, scale: 0.92, x: me ? 20 : -20 }} animate={{ opacity: 1, y: 0, scale: 1, x: 0 }} transition={{ ...spring, delay }}
      style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: '78%', display: 'flex', gap: 8, alignItems: 'flex-end', flexDirection: me ? 'row-reverse' : 'row' }}>
      {!me && <span style={{ width: 30, height: 30, borderRadius: 99, background: color, flexShrink: 0 }} />}
      <div style={{ padding: '12px 16px', borderRadius: me ? '20px 20px 6px 20px' : '20px 20px 20px 6px', background: me ? 'var(--primary)' : 'var(--soft)', color: me ? 'var(--on-primary)' : 'var(--ink)', fontWeight: 700, fontSize: 15 }}>
        {children}
      </div>
    </motion.div>
  );
}

export function Chat() {
  const save = useSave();
  const { clientId, go } = useStore();
  const c = save.agency.clients.find((x) => x.id === clientId);
  const [typing, setTyping] = useState(false);
  const [pending, setPending] = useState<QuestionId | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [c?.chat?.length, typing]);
  useEffect(() => { if (c) dot('curious', `You get ${maxQuestions(save.agency)} questions. Pick the ones that tell you the most!`); }, [c?.id]);

  if (!c) return <div style={{ padding: 40 }}><Pressable onClick={() => go('agency', -1)}>Back to the office</Pressable></div>;
  const max = maxQuestions(save.agency);
  const left = max - c.asked.length;
  const lead = c.members[0];
  const canPlan = c.status === 'inbox' || c.status === 'talking';
  const k = knows(c);
  const clashOf = (mid: string, wid: string) => (k.clash && c.clash && ((c.clash.a === mid && c.clash.wa === wid) || (c.clash.b === mid && c.clash.wb === wid)) ? c.members.find((m) => m.id === (c.clash!.a === mid ? c.clash!.b : c.clash!.a))?.name : null);

  const askQ = (q: QuestionId) => {
    if (typing || left <= 0) return;
    play('tap');
    setPending(q);
    setTyping(true);
    setTimeout(() => {
      ask(c, q);
      setTyping(false);
      setPending(null);
      play('pop');
    }, 900 + Math.random() * 500);
  };

  return (
    <div style={{ height: '100%', display: 'flex', flexWrap: 'wrap', gap: 20, padding: '24px 28px', alignItems: 'stretch' }}>
      <motion.section initial={{ x: -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={spring} className="card"
        style={{ flex: '999 1 520px', minWidth: 0, display: 'flex', flexDirection: 'column', padding: 0, overflow: 'hidden', maxHeight: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 20px', borderBottom: '2px dashed var(--line)' }}>
          <Pressable variant="soft" aria-label="Back to the office" style={{ padding: 10 }} onClick={() => go('agency', -1)}><Icon name="back" size={18} /></Pressable>
          <Family c={c} size={36} />
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 800, fontSize: 17 }}>The {c.family}s {c.vip && <Badge tone="warn">VIP</Badge>} {c.returning && <Badge tone="sun">Returning</Badge>}</p>
            <p className="muted" style={{ fontSize: 13 }}>{typing ? `${lead.name} is typing…` : 'On the phone'}</p>
          </div>
          <Badge tone={left > 0 ? 'sky' : 'soft'}>{left} question{left === 1 ? '' : 's'} left</Badge>
        </div>
        <div className="scroll" style={{ flex: 1, padding: 20, display: 'flex', flexDirection: 'column', gap: 12, minHeight: 260 }}>
          <Bubble color={lead.color}>{c.intro}</Bubble>
          {(c.chat ?? []).map((m, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <Bubble me>{questionText(m.q)}</Bubble>
              <Bubble color={lead.color} delay={0.1}>{m.a}</Bubble>
            </div>
          ))}
          {pending && <Bubble me>{questionText(pending)}</Bubble>}
          <AnimatePresence>
            {typing && (
              <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} style={{ alignSelf: 'flex-start', display: 'flex', gap: 5, padding: '14px 18px', borderRadius: 20, background: 'var(--soft)', marginLeft: 38 }}>
                {[0, 1, 2].map((i) => <motion.span key={i} animate={{ y: [0, -6, 0] }} transition={{ repeat: Infinity, duration: 0.7, delay: i * 0.12 }} style={{ width: 8, height: 8, borderRadius: 8, background: 'var(--muted)' }} />)}
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={endRef} />
        </div>
        <div style={{ padding: 16, borderTop: '2px dashed var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
          {canPlan && left > 0 ? (
            <div data-tour="chat-questions" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {QUESTIONS.filter((q) => !c.asked.includes(q.id)).map((q) => (
                <motion.button key={q.id} layout whileHover={{ y: -3, scale: 1.03 }} whileTap={{ scale: 0.95 }} disabled={typing}
                  onMouseEnter={() => play('hover')} onClick={() => askQ(q.id)}
                  className="chip" style={{ background: 'var(--card)', boxShadow: '0 3px 0 var(--shadow), inset 0 0 0 2px var(--line)', fontSize: 14, padding: '9px 14px', opacity: typing ? 0.5 : 1 }}>
                  {q.text}
                </motion.button>
              ))}
            </div>
          ) : canPlan ? <p className="muted" style={{ fontWeight: 700 }}>That's all your questions. Time to plan!</p> : null}
          {canPlan && (
            <div style={{ display: 'flex', gap: 10 }}>
              <Pressable style={{ flex: 1 }} disabled={typing} onClick={() => startPlanning(c)}>Start planning<Icon name="next" size={18} /></Pressable>
              <Pressable variant="ghost" onClick={() => { decline(c); go('agency', -1); }}>Pass</Pressable>
            </div>
          )}
        </div>
      </motion.section>

      <motion.aside data-tour="client-file" initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ ...spring, delay: 0.1 }} className="card scroll"
        style={{ flex: '1 1 300px', maxWidth: 400, padding: 20, display: 'flex', flexDirection: 'column', gap: 12, maxHeight: '100%' }}>
        <p className="eyebrow">Client file</p>
        <h2 style={{ fontSize: 22 }}>The {c.family}s</h2>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <Badge tone="sky">{c.destination === 'uor' ? 'Universal Orlando' : 'Walt Disney World'}</Badge>
          <Badge>{c.homeCity === 'LOCAL' ? 'Driving in' : `From ${originBy(c.homeCity).city}`}</Badge>
          <Badge>{clientDates(c)}</Badge>
          <Badge tone="ok">{money(c.budget)}{c.asked.includes('budget') ? (c.softBudget ? ' · a little flexible' : ' · hard limit') : ''}</Badge>
          {c.referredBy && <Badge tone="sun">Sent by the {c.referredBy}s</Badge>}
        </div>
        {c.returning && (
          <p style={{ fontSize: 13, fontWeight: 700, padding: '8px 12px', borderRadius: 14, background: 'var(--soft)', boxShadow: 'inset 0 0 0 2px var(--sun)' }}>
            Trip #{c.returning.visits} with you. Last time: {'★'.repeat(c.returning.stars)}{'☆'.repeat(5 - c.returning.stars)}. You still remember what they told you, but someone's tastes have changed.
          </p>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {[
            { label: 'Personality', value: k.persona ? `${TEMPER[c.persona.temper].label} · cares about ${LENS[c.persona.lens].label.toLowerCase()}` : '?', hint: k.persona ? `${TEMPER[c.persona.temper].hint} ${LENS[c.persona.lens].hint}` : 'Ask what makes a trip great for them.' },
            { label: 'Occasion', value: k.story ? (c.story ? STORIES[c.story.id].label : 'Just a vacation') : '?', hint: k.story ? (c.story ? `The big moment needs: ${c.story.moment.map((w) => WANTS[w].label).join(' + ')}.` : 'No special moment to nail.') : 'Ask if the trip is for anything special.' },
          ].map((f) => (
            <motion.div key={f.label} layout title={f.hint} style={{ padding: 10, borderRadius: 14, background: 'var(--soft)', display: 'flex', flexDirection: 'column', gap: 3 }}>
              <span className="muted" style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.08em', textTransform: 'uppercase' }}>{f.label}</span>
              <AnimatePresence mode="wait"><motion.span key={f.value} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={spring} style={{ fontWeight: 800, fontSize: 13 }}>{f.value}</motion.span></AnimatePresence>
              <span className="muted" style={{ fontSize: 11 }}>{f.hint}</span>
            </motion.div>
          ))}
        </div>
        {k.clash && c.clash && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} style={{ fontSize: 13, fontWeight: 700, padding: '8px 12px', borderRadius: 14, background: 'var(--warn-bg)', color: 'var(--warn-ink)' }}>
            ⚡ {c.members.find((m) => m.id === c.clash!.a)?.name} and {c.members.find((m) => m.id === c.clash!.b)?.name} want opposite things. You can't fully please both, so pick a side or find a middle ground.
          </motion.p>
        )}
        {c.members.map((m, i) => {
          const known = m.wants.filter((w) => c.revealed.includes(`${m.id}:${w.id}`));
          const hidden = m.wants.length - known.length;
          return (
            <motion.div key={m.id} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.05 }} style={{ padding: 12, borderRadius: 16, background: 'var(--soft)', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ width: 26, height: 26, borderRadius: 99, background: m.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 12 }}>{m.name[0]}</span>
                <p style={{ fontWeight: 800 }}>{m.name}, {m.age}</p>
                {m.note && <Badge tone="sky">{m.note}</Badge>}
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <AnimatePresence>
                  {known.map((w) => (
                    <motion.span key={w.id} initial={{ scale: 0, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} transition={spring} className="chip"
                      style={{ background: w.w === 2 ? 'var(--warn-bg)' : 'var(--card)', color: w.w === 2 ? 'var(--warn-ink)' : 'var(--ink)', fontSize: 12 }}>
                      {clashOf(m.id, w.id) && '⚡ '}{w.w === 2 && 'Must: '}{WANTS[w.id].label}
                    </motion.span>
                  ))}
                </AnimatePresence>
                {Array.from({ length: hidden }, (_, k) => <span key={k} className="chip" style={{ background: 'var(--card)', fontSize: 12, opacity: 0.6 }}>?</span>)}
              </div>
            </motion.div>
          );
        })}
        <p className="muted" style={{ fontSize: 12 }}>"?" means something you haven't found out yet. "Must" means it matters twice as much. ⚡ marks wants that clash.</p>
      </motion.aside>
    </div>
  );
}
