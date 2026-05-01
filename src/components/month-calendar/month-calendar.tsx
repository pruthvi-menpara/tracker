import { dayKey } from '../../domain/dates';
import type { Habit } from '../../db/types';
import styles from './month-calendar.module.css';

interface Props {
  year: number;
  monthIndex: number; // 0..11
  today: Date;
  habits: Habit[];
  completionsByDay: Record<string, string[]>; // dayKey -> habitIds
  weekStartsOn: 'mon' | 'sun';
  onDayClick: (day: string) => void;
}

export function MonthCalendar({ year, monthIndex, today, habits, completionsByDay, weekStartsOn, onDayClick }: Props) {
  const dows = weekStartsOn === 'mon'
    ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
    : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstOfMonth = new Date(year, monthIndex, 1);
  const rawFirstDow = firstOfMonth.getDay(); // 0..6 (Sun..Sat)
  const offset = weekStartsOn === 'mon' ? (rawFirstDow === 0 ? 6 : rawFirstDow - 1) : rawFirstDow;

  const todayKey = dayKey(today);
  const habitsById = new Map(habits.map((h) => [h.id, h]));

  const cells: Array<{ key: string; day?: number; dayKeyStr?: string }> = [];
  for (let i = 0; i < offset; i++) cells.push({ key: `pad-${i}` });
  for (let d = 1; d <= daysInMonth; d++) {
    const dk = dayKey(new Date(year, monthIndex, d));
    cells.push({ key: dk, day: d, dayKeyStr: dk });
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.dowRow}>
        {dows.map((d) => (
          <div key={d} className={styles.dow}>{d}</div>
        ))}
      </div>
      <div className={styles.grid}>
        {cells.map((c) => {
          if (!c.day) {
            return <div key={c.key} className={styles.cell} data-empty="true" />;
          }
          const key = c.dayKeyStr!;
          const isToday = key === todayKey;
          const future = key > todayKey;
          const habitIds = completionsByDay[key] ?? [];
          return (
            <button
              key={key}
              type="button"
              className={styles.cell}
              data-today={isToday}
              data-future={future}
              onClick={() => !future && onDayClick(key)}
            >
              <span className={styles.num} data-today={isToday}>{c.day}</span>
              <div className={styles.dots}>
                {!future &&
                  habitIds.map((id) => {
                    const habit = habitsById.get(id);
                    if (!habit) return null;
                    return <span key={id} className={styles.dot} data-color={habit.colorKey} />;
                  })}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
