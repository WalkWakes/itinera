import { useEffect, useRef, useState, type ReactNode, type CSSProperties, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform, animate, type HTMLMotionProps } from 'motion/react';
import { play } from '../audio/sound';
import { useStore } from '../state/store';

export const spring = { type: 'spring', stiffness: 420, damping: 26 } as const;
export const softSpring = { type: 'spring', stiffness: 220, damping: 24 } as const;

export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.05 } },
  exit: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
};
export const rise = {
  hidden: { opacity: 0, y: 26, scale: 0.96 },
  show: { opacity: 1, y: 0, scale: 1, transition: softSpring },
  exit: { opacity: 0, y: -14, scale: 0.97, transition: { duration: 0.16 } },
};

type BtnVariant = 'primary' | 'soft' | 'ghost' | 'dark' | 'sun';
const VARIANT: Record<BtnVariant, CSSProperties> = {
  primary: { background: 'var(--primary)', color: 'var(--on-primary)', boxShadow: '0 5px 0 var(--primary-deep)' },
  soft: { background: 'var(--card)', color: 'var(--ink)', boxShadow: '0 5px 0 var(--shadow)' },
  ghost: { background: 'transparent', color: 'var(--ink)', boxShadow: 'inset 0 0 0 2px var(--line)' },
  dark: { background: 'var(--ink)', color: 'var(--bg)', boxShadow: '0 5px 0 rgba(0,0,0,.35)' },
  sun: { background: 'var(--sun)', color: '#2B3350', boxShadow: '0 5px 0 #C99E22' },
};

/** A button that leans toward the cursor, squishes on press and plays sound. */
export function Pressable({ children, variant = 'primary', onClick, style, disabled, magnetic = true, sound = 'tap', ...rest }:
  { children: ReactNode; variant?: BtnVariant; onClick?: (e: MouseEvent<HTMLButtonElement>) => void; style?: CSSProperties; disabled?: boolean; magnetic?: boolean; sound?: 'tap' | 'pop' | 'none' } & Omit<HTMLMotionProps<'button'>, 'onClick' | 'children' | 'style'>) {
  const x = useSpring(0, spring);
  const y = useSpring(0, spring);
  const reduce = useStore((s) => s.settings.reduceMotion);
  return (
    <motion.button
      type="button"
      disabled={disabled}
      onMouseEnter={() => !disabled && play('hover')}
      onMouseMove={(e) => {
        if (!magnetic || reduce || disabled) return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * 0.18);
        y.set((e.clientY - (r.top + r.height / 2)) * 0.25);
      }}
      onMouseLeave={() => { x.set(0); y.set(0); }}
      whileHover={disabled ? undefined : { scale: 1.04 }}
      whileTap={disabled ? undefined : { scale: 0.93, y: 3 }}
      onClick={(e) => { if (disabled) return; if (sound !== 'none') play(sound); onClick?.(e); }}
      style={{ x, y, borderRadius: 999, padding: '14px 24px', fontSize: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10, opacity: disabled ? 0.45 : 1, cursor: disabled ? 'not-allowed' : 'pointer', ...VARIANT[variant], ...style }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/** Card that tilts toward the cursor with a moving highlight. */
export function TiltCard({ children, style, onClick, selected, max = 8, layoutId, className = 'card', ariaLabel }:
  { children: ReactNode; style?: CSSProperties; onClick?: (e: MouseEvent<HTMLElement>) => void; selected?: boolean; max?: number; layoutId?: string; className?: string; ariaLabel?: string }) {
  const mx = useMotionValue(0.5);
  const my = useMotionValue(0.5);
  const reduce = useStore((s) => s.settings.reduceMotion);
  const rx = useSpring(useTransform(my, [0, 1], [max, -max]), softSpring);
  const ry = useSpring(useTransform(mx, [0, 1], [-max, max]), softSpring);
  const glare = useTransform([mx, my] as never, ([a, b]: number[]) => `radial-gradient(circle at ${a * 100}% ${b * 100}%, rgba(255,255,255,.35), transparent 55%)`);
  const Tag = onClick ? motion.button : motion.div;
  return (
    <Tag
      layoutId={layoutId}
      type={onClick ? 'button' : undefined}
      aria-label={ariaLabel}
      aria-pressed={onClick && selected !== undefined ? selected : undefined}
      className={className}
      onMouseEnter={() => onClick && play('hover')}
      onMouseMove={(e: MouseEvent<HTMLElement>) => {
        if (reduce) return;
        const r = e.currentTarget.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width);
        my.set((e.clientY - r.top) / r.height);
      }}
      onMouseLeave={() => { mx.set(0.5); my.set(0.5); }}
      whileHover={{ y: -4 }}
      whileTap={onClick ? { scale: 0.97 } : undefined}
      onClick={onClick}
      style={{
        rotateX: rx, rotateY: ry, transformPerspective: 900, position: 'relative', textAlign: 'left', color: 'var(--ink)', overflow: 'hidden',
        boxShadow: selected ? '0 0 0 4px var(--primary), 0 8px 0 4px var(--primary-deep)' : undefined,
        ...style,
      }}
    >
      {children}
      {!reduce && <motion.div aria-hidden style={{ position: 'absolute', inset: 0, background: glare, pointerEvents: 'none', mixBlendMode: 'soft-light' }} />}
    </Tag>
  );
}

/** A number that rolls to its new value. */
export function Counter({ value, format = (n: number) => Math.round(n).toLocaleString(), style }: { value: number; format?: (n: number) => string; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(value);
  useEffect(() => {
    const c = animate(prev.current, value, {
      duration: 0.8, ease: [0.2, 0.9, 0.2, 1],
      onUpdate: (v) => { if (ref.current) ref.current.textContent = format(v); },
    });
    prev.current = value;
    return () => c.stop();
  }, [value, format]);
  return <span ref={ref} style={{ fontVariantNumeric: 'tabular-nums', ...style }}>{format(value)}</span>;
}

/** Pill segmented control with a sliding highlight. */
export function Segmented<T extends string>({ value, options, onChange, id }: { value: T; options: { value: T; label: string; disabled?: boolean }[]; onChange: (v: T) => void; id: string }) {
  return (
    <div role="radiogroup" style={{ display: 'inline-flex', background: 'var(--soft)', borderRadius: 999, padding: 4, gap: 2 }}>
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={o.value === value} disabled={o.disabled}
          onMouseEnter={() => play('hover')}
          onClick={() => { play('tap'); onChange(o.value); }}
          style={{ position: 'relative', padding: '9px 16px', borderRadius: 999, fontSize: 14, opacity: o.disabled ? 0.4 : 1, color: o.value === value ? 'var(--on-primary)' : 'var(--ink)', transition: 'color .2s' }}>
          {o.value === value && <motion.span layoutId={`seg-${id}`} transition={spring} style={{ position: 'absolute', inset: 0, background: 'var(--primary)', borderRadius: 999 }} />}
          <span style={{ position: 'relative' }}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => { play(on ? 'tap' : 'pop'); onChange(!on); }}
      style={{ opacity: disabled ? 0.45 : 1, boxShadow: 'inset 0 0 0 2px rgba(255,255,255,.55)', width: 58, height: 34, borderRadius: 99, background: on ? 'var(--primary)' : 'var(--line)', padding: 4, display: 'flex', justifyContent: on ? 'flex-end' : 'flex-start', transition: 'background .25s' }}>
      <motion.span layout transition={spring} style={{ width: 26, height: 26, borderRadius: 99, background: '#fff', boxShadow: '0 2px 0 rgba(0,0,0,.15)' }} />
    </button>
  );
}

export function Slider({ value, min, max, step = 1, onChange, label, disabled }: { value: number; min: number; max: number; step?: number; onChange: (v: number) => void; label: string; disabled?: boolean }) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <input type="range" aria-label={label} disabled={disabled} min={min} max={max} step={step} value={value}
      onChange={(e) => { onChange(Number(e.target.value)); play('hover'); }}
      style={{ width: '100%', padding: 0, height: 12, appearance: 'none', borderRadius: 99, background: `linear-gradient(90deg, var(--primary) ${pct}%, var(--line) ${pct}%)`, accentColor: 'var(--primary)' }} />
  );
}

export function Stepper({ value, min, max, onChange, label, disabled, editable }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string; disabled?: boolean; editable?: boolean }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { setText(String(value)); }, [value]);
  const commit = (raw: string) => {
    const n = parseInt(raw, 10);
    if (Number.isNaN(n)) { setText(String(value)); return; }
    const v = Math.max(min, Math.min(max, n));
    setText(String(v));
    if (v !== value) { play('tap'); onChange(v); }
  };
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'var(--soft)', borderRadius: 999, padding: 4 }} role="group" aria-label={label}>
      <button aria-label={`Less ${label}`} disabled={disabled || value <= min} onClick={() => { play('tap'); onChange(value - 1); }} style={{ width: 34, height: 34, borderRadius: 99, background: 'var(--card)', fontSize: 18, opacity: disabled || value <= min ? 0.4 : 1 }}>−</button>
      {editable ? (
        <input type="text" inputMode="numeric" aria-label={label} disabled={disabled} value={text}
          onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, '').slice(0, String(max).length))}
          onBlur={(e) => commit(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
          onFocus={(e) => e.target.select()}
          style={{ width: 46, textAlign: 'center', padding: '6px 4px', borderRadius: 12, fontWeight: 800, background: 'var(--card)' }} />
      ) : (
        <motion.span key={value} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} style={{ minWidth: 28, textAlign: 'center', fontWeight: 800 }}>{value}</motion.span>
      )}
      <button aria-label={`More ${label}`} disabled={disabled || value >= max} onClick={() => { play('tap'); onChange(value + 1); }} style={{ width: 34, height: 34, borderRadius: 99, background: 'var(--card)', fontSize: 18, opacity: disabled || value >= max ? 0.4 : 1 }}>+</button>
    </div>
  );
}

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const p: Record<string, ReactNode> = {
    home: <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
    save: <><rect x="4" y="3" width="16" height="18" rx="3" /><path d="M8 3v5h8V3M8 21v-6h8v6" /></>,
    rank: <><circle cx="12" cy="9" r="6" /><path d="M8.5 14l-1.5 7 5-3 5 3-1.5-7" /></>,
    star: <path d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.8z" />,
    flag: <path d="M4 21V4M4 4h12l-2 4 2 4H4" />,
    gear: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" /></>,
    plane: <path d="M10 14l-7-3 1-2 8 1 4-5a2 2 0 0 1 3 3l-5 4 1 8-2 1-3-7-3 3v3l-2 1-1-4-4-1 1-2h3z" />,
    car: <><path d="M5 16V11l2-5h10l2 5v5" /><path d="M3 16h18v3H3z" /><circle cx="7.5" cy="16" r="1.5" /><circle cx="16.5" cy="16" r="1.5" /></>,
    bed: <><path d="M3 18V7M21 18v-5a3 3 0 0 0-3-3H10v8M3 14h18" /><circle cx="6.5" cy="10.5" r="1.5" /></>,
    ticket: <><path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4z" /><path d="M14 7v10" strokeDasharray="2 2" /></>,
    check: <path d="M5 12l5 5 9-10" />,
    back: <path d="M15 5l-7 7 7 7" />,
    next: <path d="M9 5l7 7-7 7" />,
    plus: <path d="M12 5v14M5 12h14" />,
    trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
    download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
    upload: <path d="M12 20V9M7 14l5-5 5 5M5 4h14" />,
    edit: <path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4" />,
    users: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6" /></>,
    sparkle: <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6" />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{p[name]}</svg>
  );
}

export function Badge({ children, tone = 'soft' }: { children: ReactNode; tone?: 'soft' | 'ok' | 'warn' | 'sun' | 'sky' }) {
  const t = {
    soft: { background: 'var(--soft)', color: 'var(--ink)' },
    ok: { background: 'var(--ok-bg)', color: 'var(--ok-ink)' },
    warn: { background: 'var(--warn-bg)', color: 'var(--warn-ink)' },
    sun: { background: 'var(--sun)', color: '#2B3350' },
    sky: { background: 'var(--sky)', color: '#fff' },
  }[tone];
  return <span className="chip" style={{ ...t, fontSize: 12, padding: '5px 10px' }}>{children}</span>;
}

/** Small tag that says whether a price is official or modeled. */
export function PriceSource({ kind }: { kind: 'official' | 'reported' | 'est' }) {
  const label = kind === 'official' ? 'Official' : kind === 'reported' ? 'Published rate' : 'Est.';
  return <span title={kind === 'est' ? 'Modeled from real price ranges' : 'Based on published resort pricing'} style={{ fontSize: 10, fontWeight: 800, letterSpacing: '.06em', textTransform: 'uppercase', padding: '3px 7px', borderRadius: 8, background: kind === 'est' ? 'var(--soft)' : 'var(--ok-bg)', color: kind === 'est' ? 'var(--muted)' : 'var(--ok-ink)' }}>{label}</span>;
}
