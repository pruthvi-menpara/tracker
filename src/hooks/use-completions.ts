import { useCallback, useEffect, useState } from 'react';
import {
  listCompletionsForHabit,
  listCompletionsInRange,
  toggleCompletion,
} from '../db/queries';

export function useCompletionsForHabit(habitId: string | null) {
  const [completions, setCompletions] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    if (!habitId) {
      setCompletions([]);
      return;
    }
    setCompletions(await listCompletionsForHabit(habitId));
  }, [habitId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (day: string, force?: 'on' | 'off') => {
      if (!habitId) return;
      await toggleCompletion(habitId, day, force);
      await refresh();
    },
    [habitId, refresh],
  );

  return { completions, toggle, refresh };
}

export function useCompletionsInRange(startDay: string, endDay: string) {
  const [completions, setCompletions] = useState<{ habitId: string; day: string }[]>([]);

  const refresh = useCallback(async () => {
    setCompletions(await listCompletionsInRange(startDay, endDay));
  }, [startDay, endDay]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { completions, refresh };
}
