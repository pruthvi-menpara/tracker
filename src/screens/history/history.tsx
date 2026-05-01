import { useEffect, useMemo, useState } from 'react';
import { Heatmap } from '../../components/heatmap/heatmap';
import { DayDetailSheet } from '../../components/day-detail-sheet/day-detail-sheet';
import { useHabits } from '../../hooks/use-habits';
import { useSettings } from '../../hooks/use-settings';
import {
  listCompletionsForHabit,
  listCompletionsForDay,
  toggleCompletion,
} from '../../db/queries';
import styles from './history.module.css';

const WEEKS = 12;

export function HistoryScreen() {
  const today = useMemo(() => new Date(), []);
  const { habits } = useHabits();
  const { settings } = useSettings();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [perHabit, setPerHabit] = useState<Record<string, Set<string>>>({});

  useEffect(() => {
    setSelected(new Set(habits.map((h) => h.id)));
  }, [habits]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        habits.map(async (h) => [h.id, new Set(await listCompletionsForHabit(h.id))] as const),
      );
      if (!cancelled) {
        const next: Record<string, Set<string>> = {};
        for (const [id, set] of entries) next[id] = set;
        setPerHabit(next);
      }
    })();
    return () => { cancelled = true; };
  }, [habits]);

  const [daySheet, setDaySheet] = useState<string | null>(null);
  const [dayDone, setDayDone] = useState<Set<string>>(new Set());

  async function openDay(day: string) {
    setDaySheet(day);
    setDayDone(new Set(await listCompletionsForDay(day)));
  }

  async function toggleOnDay(habitId: string) {
    if (!daySheet) return;
    await toggleCompletion(habitId, daySheet);
    const refreshed = await listCompletionsForHabit(habitId);
    setPerHabit((prev) => ({ ...prev, [habitId]: new Set(refreshed) }));
    setDayDone((prev) => {
      const next = new Set(prev);
      if (next.has(habitId)) next.delete(habitId); else next.add(habitId);
      return next;
    });
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <div className={styles.title}>History</div>
      </div>

      <div className={styles.filters}>
        {habits.map((h) => (
          <button
            key={h.id}
            type="button"
            className={styles.chip}
            data-color={h.colorKey}
            aria-pressed={selected.has(h.id)}
            onClick={() => setSelected((prev) => {
              const next = new Set(prev);
              if (next.has(h.id)) next.delete(h.id); else next.add(h.id);
              return next;
            })}
          >
            {h.icon} {h.name}
          </button>
        ))}
      </div>

      {habits.filter((h) => selected.has(h.id)).map((h) => (
        <div key={h.id} className={styles.block}>
          <div className={styles.blockTitle}>{h.icon} {h.name}</div>
          <div className={styles.blockSub}>Last {WEEKS} weeks</div>
          <Heatmap
            today={today}
            weeks={WEEKS}
            weekStart={settings.weekStartsOn}
            completions={perHabit[h.id] ?? new Set()}
            colorKey={h.colorKey}
            onClickDay={openDay}
          />
        </div>
      ))}

      <DayDetailSheet
        open={daySheet !== null}
        day={daySheet}
        habits={habits}
        doneHabitIds={dayDone}
        onToggle={toggleOnDay}
        onClose={() => setDaySheet(null)}
      />
    </div>
  );
}
