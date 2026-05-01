import { addDays, dayKey, isWeekend, startOfWeek, type WeekStart } from '../../domain/dates';
import { isRequiredDay } from '../../domain/frequency';
import { calculateStreak } from '../../domain/streak';
import type { Habit } from '../../db/types';
import styles from './habit-card.module.css';

interface Props {
  habit: Habit;
  today: Date;
  focalDay: string;
  completions: string[];
  weekStart: WeekStart;
  onToggle: () => void;
  onEdit: () => void;
}

export function HabitCard({
  habit,
  today,
  focalDay,
  completions,
  weekStart,
  onToggle,
  onEdit,
}: Props) {
  const done = new Set(completions);
  const isOn = done.has(focalDay);

  const weekStartDate = startOfWeek(today, weekStart);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStartDate, i));
  const thisWeekCount = weekDays.filter((d) => done.has(dayKey(d))).length;

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const thisMonthCount = completions.filter(
    (day) => day >= dayKey(monthStart) && day <= dayKey(monthEnd),
  ).length;

  const streak = calculateStreak(habit.frequency, completions, today, weekStart);

  const subtitle = buildSubtitle(habit, isOn, focalDay, thisWeekCount);

  const todayKey = dayKey(today);

  return (
    <div className={styles.card} data-color={habit.colorKey}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.icon}
          onClick={onEdit}
          aria-label={`Edit ${habit.name}`}
        >
          {habit.icon}
        </button>
        <div className={styles.meta}>
          <div className={styles.name}>{habit.name}</div>
          <div className={styles.sub}>{subtitle}</div>
        </div>
        <button
          type="button"
          className={styles.toggle}
          data-on={isOn}
          onClick={onToggle}
          aria-label={isOn ? `Unmark ${habit.name}` : `Mark ${habit.name} done`}
        >
          <span className={styles.knob} />
        </button>
      </div>

      <div className={styles.week}>
        {weekDays.map((d, i) => {
          const key = dayKey(d);
          const isToday = key === todayKey;
          const state = cellState(habit, d, i, done, thisWeekCount);
          return <div key={key} className={styles.cell} data-state={state} data-today={isToday} />;
        })}
      </div>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <div className={styles.val}>{thisWeekCount}</div>
          <div className={styles.lbl}>this week</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.val}>{thisMonthCount}</div>
          <div className={styles.lbl}>this month</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.val}>{streak}</div>
          <div className={styles.lbl}>day streak</div>
        </div>
      </div>
    </div>
  );
}

function buildSubtitle(habit: Habit, isOn: boolean, focalDay: string, weekCount: number): string {
  if (habit.frequency.kind === 'weekly_n') {
    return `${weekCount} of ${habit.frequency.n} this week`;
  }
  if (focalDay === todayKeyFast()) {
    return isOn ? 'Completed today' : 'Not marked today';
  }
  return isOn ? `Completed ${focalDay}` : `Not marked ${focalDay}`;
}

function todayKeyFast(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function cellState(
  habit: Habit,
  date: Date,
  indexInWeek: number,
  done: Set<string>,
  weekCount: number,
): 'done' | 'bonus' | 'optional' | 'idle' {
  if (habit.frequency.kind === 'weekly_n') {
    return indexInWeek < weekCount ? 'done' : 'idle';
  }
  if (done.has(dayKey(date))) {
    if (habit.frequency.kind === 'weekdays' && isWeekend(date)) return 'bonus';
    return 'done';
  }
  if (!isRequiredDay(habit.frequency, date)) return 'optional';
  return 'idle';
}
