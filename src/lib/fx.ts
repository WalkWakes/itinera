import { create } from 'zustand';

export type Mood = 'happy' | 'excited' | 'worried' | 'sleepy' | 'rainy' | 'hungry' | 'curious';

interface Flyer { id: number; x: number; y: number; label: string; color: string; }
interface Burst { id: number; x: number; y: number; }
export interface Toast { id: number; title: string; body: string; icon: string; }

interface FxState {
  mood: Mood;
  say: string;
  sayKey: number;
  flyers: Flyer[];
  bursts: Burst[];
  dotHop: number;
  toasts: Toast[];
  toast: (t: Omit<Toast, 'id'>) => void;
  clearToast: (id: number) => void;
  setDot: (mood: Mood, say?: string) => void;
  hop: () => void;
  fly: (x: number, y: number, label: string, color: string) => void;
  burst: (x: number, y: number) => void;
  clearFlyer: (id: number) => void;
  clearBurst: (id: number) => void;
}

let n = 0;
export const useFx = create<FxState>((set) => ({
  mood: 'happy',
  say: '',
  sayKey: 0,
  flyers: [],
  bursts: [],
  dotHop: 0,
  toasts: [],
  toast: (t) => {
    const id = ++n;
    set((s) => ({ toasts: [...s.toasts, { ...t, id }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), 4200);
  },
  clearToast: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
  setDot: (mood, say) => set((s) => ({ mood, say: say ?? s.say, sayKey: say ? s.sayKey + 1 : s.sayKey })),
  hop: () => set((s) => ({ dotHop: s.dotHop + 1 })),
  fly: (x, y, label, color) => set((s) => ({ flyers: [...s.flyers, { id: ++n, x, y, label, color }] })),
  burst: (x, y) => set((s) => ({ bursts: [...s.bursts, { id: ++n, x, y }] })),
  clearFlyer: (id) => set((s) => ({ flyers: s.flyers.filter((f) => f.id !== id) })),
  clearBurst: (id) => set((s) => ({ bursts: s.bursts.filter((b) => b.id !== id) })),
}));

/** Say something through Dot, from anywhere. */
export const dot = (mood: Mood, say?: string) => useFx.getState().setDot(mood, say);
