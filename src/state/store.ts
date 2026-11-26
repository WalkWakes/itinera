import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeId } from '../theme/themes';
import type { AmbientId } from '../audio/sound';
import type { CabinId } from '../data/travel';

export type ScreenId =
  | 'home' | 'saves' | 'settings' | 'coming-soon'
  | 'plan-setup' | 'plan-flights' | 'plan-transport' | 'plan-hotel' | 'plan-tickets' | 'plan-review';

export interface Guest { id: string; name: string; age: number; }

export interface Trip {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  mode: 'free' | 'scenario';
  depth: 'overview' | 'simulation';
  homeCity: string;     // origin airport code, or 'LOCAL' to drive in
  arriveAirport: 'MCO' | 'SFB';
  checkIn: string;      // ISO yyyy-mm-dd
  nights: number;
  budget: number | null;
  guests: Guest[];
  flightId: string | null;
  cabin: CabinId;
  bags: number;
  transport: string | null;
  resortId: string | null;
  roomId: string | null;
  ticket: { days: number; hopper: boolean; waterPark: boolean } | null;
  done: boolean;
}

export interface SaveSlot { id: string; name: string; createdAt: number; trips: Trip[]; xp: number; color: string; }

interface Settings {
  theme: ThemeId;
  sfx: number;
  music: number;
  ambient: AmbientId;
  reduceMotion: boolean;
  difficulty: 'basic' | 'advanced';
  hints: boolean;
}

interface State {
  settings: Settings;
  saves: SaveSlot[];
  activeSaveId: string | null; // null = quick play (nothing saved)
  quickTrips: Trip[];           // trips for quick play live only in memory
  screen: ScreenId;
  dir: 1 | -1;
  currentTripId: string | null;
  comingSoon: string;
  setSettings: (p: Partial<Settings>) => void;
  go: (s: ScreenId, dir?: 1 | -1) => void;
  createSave: (name: string) => string;
  renameSave: (id: string, name: string) => void;
  duplicateSave: (id: string) => void;
  deleteSave: (id: string) => void;
  useSave: (id: string | null) => void;
  importSave: (s: SaveSlot) => void;
  newTrip: () => string;
  updateTrip: (p: Partial<Trip>) => void;
  addXp: (n: number) => void;
  openTrip: (id: string) => void;
  deleteTrip: (id: string) => void;
  showComingSoon: (what: string) => void;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
const SLOT_COLORS = ['#5BA35A', '#4FB3BF', '#F6C945', '#EE7D6B', '#B9A6E0', '#C8642B'];

function addDays(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function defaultTrip(): Trip {
  const start = addDays(new Date().toISOString().slice(0, 10), 75);
  return {
    id: uid(), name: 'My dream trip', createdAt: Date.now(), updatedAt: Date.now(),
    mode: 'free', depth: 'overview', homeCity: 'ATL', arriveAirport: 'MCO',
    checkIn: start < '2027-01-03' ? '2027-03-08' : start, nights: 5, budget: 7000,
    guests: [{ id: uid(), name: 'Adult 1', age: 35 }, { id: uid(), name: 'Adult 2', age: 34 }, { id: uid(), name: 'Kid 1', age: 8 }],
    flightId: null, cabin: 'main', bags: 2, transport: null, resortId: null, roomId: null, ticket: null, done: false,
  };
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const tripsOf = (s: State) =>
        s.activeSaveId ? s.saves.find((x) => x.id === s.activeSaveId)?.trips ?? [] : s.quickTrips;
      const writeTrips = (s: State, trips: Trip[]): Partial<State> =>
        s.activeSaveId
          ? { saves: s.saves.map((x) => (x.id === s.activeSaveId ? { ...x, trips } : x)) }
          : { quickTrips: trips };

      return {
        settings: { theme: 'meadow', sfx: 0.6, music: 0.35, ambient: 'off', reduceMotion: false, difficulty: 'basic', hints: true },
        saves: [],
        activeSaveId: null,
        quickTrips: [],
        screen: 'home',
        dir: 1,
        currentTripId: null,
        comingSoon: '',
        setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
        go: (screen, dir = 1) => set({ screen, dir }),
        createSave: (name) => {
          const id = uid();
          set((s) => ({
            saves: [...s.saves, { id, name: name || `Save ${s.saves.length + 1}`, createdAt: Date.now(), trips: [], xp: 0, color: SLOT_COLORS[s.saves.length % SLOT_COLORS.length] }],
            activeSaveId: id,
          }));
          return id;
        },
        renameSave: (id, name) => set((s) => ({ saves: s.saves.map((x) => (x.id === id ? { ...x, name } : x)) })),
        duplicateSave: (id) => set((s) => {
          const src = s.saves.find((x) => x.id === id);
          if (!src) return {};
          return { saves: [...s.saves, { ...structuredClone(src), id: uid(), name: src.name + ' copy', createdAt: Date.now() }] };
        }),
        deleteSave: (id) => set((s) => ({ saves: s.saves.filter((x) => x.id !== id), activeSaveId: s.activeSaveId === id ? null : s.activeSaveId })),
        useSave: (id) => set({ activeSaveId: id, currentTripId: null }),
        importSave: (slot) => set((s) => ({ saves: [...s.saves, { ...slot, id: uid(), name: slot.name + ' (imported)' }] })),
        newTrip: () => {
          const t = defaultTrip();
          set((s) => ({ ...writeTrips(s, [...tripsOf(s), t]), currentTripId: t.id }));
          return t.id;
        },
        updateTrip: (p) => set((s) => {
          const id = s.currentTripId;
          if (!id) return {};
          return writeTrips(s, tripsOf(s).map((t) => (t.id === id ? { ...t, ...p, updatedAt: Date.now() } : t)));
        }),
        addXp: (n) => set((s) => (s.activeSaveId ? { saves: s.saves.map((x) => (x.id === s.activeSaveId ? { ...x, xp: x.xp + n } : x)) } : {})),
        openTrip: (id) => set({ currentTripId: id }),
        deleteTrip: (id) => set((s) => writeTrips(s, tripsOf(s).filter((t) => t.id !== id))),
        showComingSoon: (what) => set({ comingSoon: what, screen: 'coming-soon', dir: 1 }),
      };
    },
    {
      name: 'itinera-v1',
      partialize: (s) => ({ settings: s.settings, saves: s.saves, activeSaveId: s.activeSaveId }),
    },
  ),
);

export function useTrips() {
  return useStore((s) => (s.activeSaveId ? s.saves.find((x) => x.id === s.activeSaveId)?.trips ?? [] : s.quickTrips));
}

export function useTrip(): Trip | null {
  const trips = useTrips();
  const id = useStore((s) => s.currentTripId);
  return trips.find((t) => t.id === id) ?? null;
}
