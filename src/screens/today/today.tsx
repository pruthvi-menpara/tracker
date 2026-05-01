import { useMemo, useState } from 'react';
import { WeekStrip } from '../../components/week-strip/week-strip';
import { HabitCard } from '../../components/habit-card/habit-card';
import { useHabits } from '../../hooks/use-habits';
import { useSettings } from '../../hooks/use-settings';
import { useCompletionsInRange } from '../../hooks/use-completions';
import { addDays, dayKey, startOfWeek } from '../../domain/dates';
import { toggleCompletion } from '../../db/queries';
import styles from './today.module.css';

const WEEK_DAY_LONG = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface TodayProps {
  onAddHabit: () => void;
  onEditHabit: (habitId: string) => void;
}

export function TodayScreen({ onAddHabit, onEditHabit }: TodayProps) {
  const today = useMemo(() => new Date(), []);
  const { habits, refresh } = useHabits();
  const { settings } = useSettings();
  const [focalDay, setFocalDay] = useState(() => dayKey(today));

  const start = startOfWeek(today, settings.weekStartsOn);
  const end = addDays(start, 6);
  const { completions, refresh: refreshCompletions } = useCompletionsInRange(
    dayKey(start),
    dayKey(end),
  );

  const initials = settings.userName?.trim().slice(0, 2).toUpperCase() || '·';

  async function handleToggle(habitId: string) {
    await toggleCompletion(habitId, focalDay);
    await refreshCompletions();
    await refresh();
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <div>
          <div className={styles.greet}>
            {WEEK_DAY_LONG[today.getDay()]}, {today.getDate()} {MONTH_SHORT[today.getMonth()]}
          </div>
          <div className={styles.title}>My Habits</div>
        </div>
        <div className={styles.avatar} aria-label={settings.userName ?? 'Anonymous'}>{initials}</div>
      </div>

      <WeekStrip today={today} focalDay={focalDay} weekStart={settings.weekStartsOn} onSelect={setFocalDay} />

      <div className={styles.list}>
        <div className={styles.sectionLabel}>TODAY</div>

        {habits.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyTitle}>No habits yet.</div>
            <div className={styles.emptyBody}>Start tracking what matters.</div>
            <button type="button" className={styles.addBtn} onClick={onAddHabit}>+ Add new habit</button>
          </div>
        ) : (
          <>
            {habits.map((h) => (
              <HabitCard
                key={h.id}
                habit={h}
                today={today}
                focalDay={focalDay}
                weekStart={settings.weekStartsOn}
                completions={completions
                  .filter((c) => c.habitId === h.id)
                  .map((c) => c.day)}
                onToggle={() => handleToggle(h.id)}
                onEdit={() => onEditHabit(h.id)}
              />
            ))}
            <button type="button" className={styles.addBtn} onClick={onAddHabit}>+ Add new habit</button>
          </>
        )}
      </div>
    </div>
  );
}
