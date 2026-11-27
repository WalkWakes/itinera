import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { ThemeId } from '../theme/themes';
import type { AmbientId } from '../audio/sound';
import type { CabinId } from '../data/travel';
import type { ParkId } from '../data/tickets';
import type { AgencyState } from '../data/agencyState';
import { normalizeSave, normalizeSettings, normalizeTrip, SAVE_SCHEMA, STARTING_UNLOCKS } from './migrate';

export type ScreenId =
  | 'title' | 'home' | 'settings' | 'library' | 'rank' | 'achievements' | 'tutorials' | 'shop' | 'scenarios' | 'coming-soon'
  | 'agency' | 'agency-chat' | 'agency-reel'
  | 'plan-setup' | 'plan-flights' | 'plan-transport' | 'plan-hotel' | 'plan-tickets' | 'plan-review';

export interface Guest { id: string; name: string; age: number; }
export interface TicketPlan { dates: string[]; parks: Record<string, ParkId>; hopper: boolean; waterPark: boolean; express: Record<string, 'standard' | 'unlimited'>; }
export interface GuestPass { id: string; owned: boolean; }
export interface ScenarioResult { stars: number; met: string[]; xp: number; points: number; unlocked: string[]; }

export interface Trip {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  kind: 'sandbox' | 'career' | 'scenario' | 'client';
  scenarioId: string | null;
  clientId: string | null;
  destination: 'wdw' | 'uor';
  depth: 'overview' | 'simulation';
  homeCity: string;     // origin airport code, or 'LOCAL' to drive in
  arriveAirport: 'MCO' | 'SFB';
  checkIn: string;      // ISO yyyy-mm-dd
  nights: number;
  budget: number | null;
  guests: Guest[];
  outboundId: string | null;
  returnId: string | null;
  cabin: CabinId;
  bags: number;
  transport: string | null;
  resortId: string | null;
  roomId: string | null;
  ticket: TicketPlan | null;
  flResident: boolean;
  passes: Record<string, GuestPass>;
  done: boolean;
  result: ScenarioResult | null;
}

export interface SaveStats { tripsBooked: number; themesTried: string[]; spent: number; purchases: number; }

export interface SaveSlot {
  schema: number;
  id: string;
  name: string;
  createdAt: number;
  lastPlayed: number;
  color: string;
  trips: Trip[];
  xp: number;
  points: number;
  unlocks: string[];
  achievements: string[];
  scenarioStars: Record<string, number>;
  stats: SaveStats;
  agency: AgencyState;
}

export interface Settings {
  theme: ThemeId;
  sfx: number;
  music: number;
  ambient: AmbientId;
  reduceMotion: boolean;
  difficulty: 'basic' | 'advanced';
  hints: boolean;
  toursSeen: string[];
  installedPacks: string[];
  fullscreen: boolean;
  debug: boolean;
}

interface State {
  settings: Settings;
  saves: SaveSlot[];
  activeSaveId: string | null; // null = quick play
  quick: SaveSlot;             // quick play lives only in memory
  screen: ScreenId;
  dir: 1 | -1;
  currentTripId: string | null;
  comingSoon: string;
  tour: string | null;
  clientId: string | null;
  setSettings: (p: Partial<Settings>) => void;
  go: (s: ScreenId, dir?: 1 | -1) => void;
  createSave: (name: string) => string;
  renameSave: (id: string, name: string) => void;
  duplicateSave: (id: string) => void;
  deleteSave: (id: string) => void;
  loadSave: (id: string | null) => void;
  importSave: (raw: unknown) => boolean;
  newTrip: (kind: Trip['kind'], preset?: Partial<Trip>) => string;
  updateTrip: (p: Partial<Trip>) => void;
  openTrip: (id: string) => void;
  deleteTrip: (id: string) => void;
  patchSave: (fn: (s: SaveSlot) => Partial<SaveSlot>) => void;
  showComingSoon: (what: string) => void;
  startTour: (id: string | null) => void;
  openClient: (id: string | null, screen?: ScreenId) => void;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
const SLOT_COLORS = ['#5BA35A', '#4FB3BF', '#F6C945', '#EE7D6B', '#B9A6E0', '#C8642B'];

export function addDaysIso(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export function blankSave(name: string, color: string): SaveSlot {
  return normalizeSave({ id: uid(), name, color, unlocks: [...STARTING_UNLOCKS] });
}

function defaultTrip(kind: Trip['kind']): Trip {
  const start = addDaysIso(new Date().toISOString().slice(0, 10), 75);
  return normalizeTrip({
    id: uid(), kind, name: kind === 'career' ? 'Career trip' : 'My dream trip',
    checkIn: start < '2027-01-03' ? '2027-03-08' : start, nights: 5, budget: 7000,
    homeCity: kind === 'career' ? 'LOCAL' : 'ATL',
    guests: [{ id: uid(), name: 'Adult 1', age: 35 }, { id: uid(), name: 'Adult 2', age: 34 }, { id: uid(), name: 'Kid 1', age: 8 }],
  });
}

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const writeActive = (s: State, fn: (x: SaveSlot) => SaveSlot): Partial<State> =>
        s.activeSaveId ? { saves: s.saves.map((x) => (x.id === s.activeSaveId ? fn(x) : x)) } : { quick: fn(s.quick) };

      return {
        settings: normalizeSettings({}),
        saves: [],
        activeSaveId: null,
        quick: blankSave('Quick play', '#B9A6E0'),
        screen: 'title',
        dir: 1,
        currentTripId: null,
        comingSoon: '',
        tour: null,
        clientId: null,
        setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
        go: (screen, dir = 1) => set({ screen, dir }),
        createSave: (name) => {
          const slot = blankSave(name || `Save ${get().saves.length + 1}`, SLOT_COLORS[get().saves.length % SLOT_COLORS.length]);
          set((s) => ({ saves: [...s.saves, slot], activeSaveId: slot.id, currentTripId: null }));
          return slot.id;
        },
        renameSave: (id, name) => set((s) => ({ saves: s.saves.map((x) => (x.id === id ? { ...x, name } : x)) })),
        duplicateSave: (id) => set((s) => {
          const src = s.saves.find((x) => x.id === id);
          if (!src) return {};
          return { saves: [...s.saves, { ...structuredClone(src), id: uid(), name: src.name + ' copy', createdAt: Date.now() }] };
        }),
        deleteSave: (id) => set((s) => ({ saves: s.saves.filter((x) => x.id !== id), activeSaveId: s.activeSaveId === id ? null : s.activeSaveId })),
        loadSave: (id) => set((s) => ({
          activeSaveId: id, currentTripId: null,
          saves: s.saves.map((x) => (x.id === id ? { ...x, lastPlayed: Date.now() } : x)),
          quick: id === null ? blankSave('Quick play', '#B9A6E0') : s.quick,
        })),
        importSave: (raw) => {
          const r = raw as Record<string, unknown> | null;
          const src = (r && typeof r === 'object' && 'save' in r ? r.save : raw) as Record<string, unknown> | null;
          if (!src || typeof src !== 'object' || !Array.isArray(src.trips)) return false;
          const slot = normalizeSave({ ...src, id: uid(), name: String(src.name ?? 'Imported') + ' (imported)' });
          set((s) => ({ saves: [...s.saves, slot] }));
          return true;
        },
        newTrip: (kind, preset) => {
          const t = normalizeTrip({ ...defaultTrip(kind), ...preset, kind, id: uid() });
          set((s) => ({ ...writeActive(s, (x) => ({ ...x, trips: [...x.trips, t] })), currentTripId: t.id }));
          return t.id;
        },
        updateTrip: (p) => set((s) => {
          const id = s.currentTripId;
          if (!id) return {};
          return writeActive(s, (x) => ({ ...x, trips: x.trips.map((t) => (t.id === id ? { ...t, ...p, updatedAt: Date.now() } : t)) }));
        }),
        openTrip: (id) => set({ currentTripId: id }),
        deleteTrip: (id) => set((s) => writeActive(s, (x) => ({ ...x, trips: x.trips.filter((t) => t.id !== id) }))),
        patchSave: (fn) => set((s) => writeActive(s, (x) => ({ ...x, ...fn(x) }))),
        showComingSoon: (what) => set({ comingSoon: what, screen: 'coming-soon', dir: 1 }),
        startTour: (id) => set({ tour: id }),
        openClient: (id, screen) => set((s) => ({ clientId: id, screen: screen ?? s.screen, dir: 1 })),
      };
    },
    {
      name: 'itinera-v1',
      version: SAVE_SCHEMA,
      partialize: (s) => ({ settings: s.settings, saves: s.saves, activeSaveId: s.activeSaveId }),
      // Every stored shape (older or newer) is normalized in merge, so saves from any version keep loading.
      migrate: (persisted) => persisted as never,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        const saves = Array.isArray(p.saves) ? p.saves.map((x) => normalizeSave(x)) : [];
        return {
          ...current,
          settings: normalizeSettings(p.settings ?? {}),
          saves,
          activeSaveId: saves.some((x) => x.id === p.activeSaveId) ? (p.activeSaveId as string) : null,
        };
      },
    },
  ),
);

export function useSave(): SaveSlot {
  return useStore((s) => (s.activeSaveId ? s.saves.find((x) => x.id === s.activeSaveId) ?? s.quick : s.quick));
}

export function useTrips() {
  return useSave().trips;
}

export function useTrip(): Trip | null {
  const trips = useTrips();
  const id = useStore((s) => s.currentTripId);
  return trips.find((t) => t.id === id) ?? null;
}

export function activeSave(): SaveSlot {
  const s = useStore.getState();
  return s.activeSaveId ? s.saves.find((x) => x.id === s.activeSaveId) ?? s.quick : s.quick;
}
