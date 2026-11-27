import { activeSave, useStore, type Trip } from '../state/store';
import { ACHIEVEMENTS } from '../data/achievements';
import { scenarioById, grade } from '../data/scenarios';
import { unlockById } from '../data/unlocks';
import { costOf } from './cost';
import { useFx, dot } from './fx';
import { play } from '../audio/sound';

/** Check every achievement and award new ones (toast + XP). */
export function checkAchievements(trip?: Trip) {
  const s = activeSave();
  const fresh = ACHIEVEMENTS.filter((a) => !s.achievements.includes(a.id) && a.check(s, trip));
  if (!fresh.length) return [];
  useStore.getState().patchSave((x) => ({ achievements: [...x.achievements, ...fresh.map((a) => a.id)], xp: x.xp + fresh.reduce((n, a) => n + a.xp, 0) }));
  fresh.forEach((a, i) => setTimeout(() => { useFx.getState().toast({ title: a.name, body: a.desc, icon: a.icon }); play('success'); }, 900 + i * 1400));
  return fresh;
}

/** Book a trip: XP, scenario grading, rewards, achievements. Returns the scenario result if any. */
export function bookTrip(t: Trip) {
  const st = useStore.getState();
  const s = activeSave();
  const first = !t.done;
  const c = costOf(t);
  let result = t.result;
  let xp = 0, points = 0;
  let newUnlocks: string[] = [];

  if (t.kind === 'scenario') {
    const sc = scenarioById(t.scenarioId);
    if (sc) {
      const g = grade(sc, t);
      const prevStars = s.scenarioStars[sc.id] ?? 0;
      const k = g.stars / 3;
      // Only pay out the improvement over your best previous run, so replays can't be farmed.
      const prevK = prevStars / 3;
      xp = Math.round(sc.rewards.xp * Math.max(0, k - prevK));
      points = Math.round(sc.rewards.points * Math.max(0, k - prevK));
      newUnlocks = prevStars ? [] : sc.rewards.unlocks.filter((u) => !s.unlocks.includes(u));
      result = { stars: g.stars, met: g.met, xp, points, unlocked: newUnlocks };
      st.patchSave((x) => ({ scenarioStars: { ...x.scenarioStars, [sc.id]: Math.max(prevStars, g.stars) } }));
    }
  } else if (first) {
    xp = 150 + (t.budget !== null && c.total <= t.budget ? 100 : 0);
    points = t.kind === 'career' ? 40 : 0;
  }

  st.patchSave((x) => ({
    xp: x.xp + xp,
    points: x.points + points,
    unlocks: [...new Set([...x.unlocks, ...newUnlocks])],
    stats: { ...x.stats, tripsBooked: x.stats.tripsBooked + (first ? 1 : 0), spent: x.stats.spent + (first ? c.total : 0) },
  }));
  st.updateTrip({ done: true, result });
  if (newUnlocks.length) {
    setTimeout(() => newUnlocks.forEach((u, i) => setTimeout(() => useFx.getState().toast({ title: 'Unlocked!', body: unlockById(u)?.label ?? u, icon: 'sparkle' }), i * 1200)), 600);
  }
  checkAchievements({ ...t, done: true });
  return { xp, points, result };
}

export function buyUnlock(id: string) {
  const u = unlockById(id);
  const s = activeSave();
  if (!u || u.cost === null || s.unlocks.includes(id) || s.points < u.cost) return false;
  if (u.requires && !s.unlocks.includes(u.requires)) return false;
  useStore.getState().patchSave((x) => ({ points: x.points - u.cost!, unlocks: [...x.unlocks, id], stats: { ...x.stats, purchases: x.stats.purchases + 1 } }));
  play('coin');
  dot('excited', `Unlocked ${u.label}!`);
  checkAchievements();
  return true;
}
