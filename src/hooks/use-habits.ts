import { useCallback, useEffect, useState } from 'react';
import type { Habit } from '../db/types';
import {
  listHabits,
  insertHabit,
  updateHabit,
  archiveHabit,
  deleteHabitHard,
} from '../db/queries';

export function useHabits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const next = await listHabits();
    setHabits(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next = await listHabits();
      if (!cancelled) {
        setHabits(next);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const create = useCallback(
    async (habit: Habit) => {
      await insertHabit(habit);
      await refresh();
    },
    [refresh],
  );

  const update = useCallback(
    async (habit: Habit) => {
      await updateHabit(habit);
      await refresh();
    },
    [refresh],
  );

  const archive = useCallback(
    async (id: string) => {
      await archiveHabit(id);
      await refresh();
    },
    [refresh],
  );

  const removePermanent = useCallback(
    async (id: string) => {
      await deleteHabitHard(id);
      await refresh();
    },
    [refresh],
  );

  return { habits, loading, refresh, create, update, archive, removePermanent };
}
