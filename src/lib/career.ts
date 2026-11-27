import { useSave, useTrip } from '../state/store';
import { isUnlocked } from '../data/unlocks';

/** Whether the current trip is a Career trip, and a helper to test unlocks for it. */
export function useCareer() {
  const trip = useTrip();
  const save = useSave();
  const career = trip?.kind === 'career';
  return { career, has: (id: string) => isUnlocked(save.unlocks, id, career), unlocks: save.unlocks };
}
