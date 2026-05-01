import { addDays, dayKey, startOfWeek, type WeekStart } from '../../domain/dates';
import styles from './heatmap.module.css';

interface Props {
  today: Date;
  weeks: number;
  weekStart: WeekStart;
  completions: Set<string>;
  colorKey: string;
  onClickDay?: (day: string) => void;
}

export function Heatmap({ today, weeks, weekStart, completions, colorKey, onClickDay }: Props) {
  const current = startOfWeek(today, weekStart);
  const start = addDays(current, -7 * (weeks - 1));

  const squares: { key: string; day: string; isFuture: boolean }[] = [];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const date = addDays(addDays(start, 7 * w), d);
      const k = dayKey(date);
      squares.push({ key: k, day: k, isFuture: k > dayKey(today) });
    }
  }

  return (
    <div className={styles.scroller} data-color={colorKey}>
      <div className={styles.grid} style={{ gridTemplateColumns: `repeat(${weeks}, 12px)` }}>
        {squares.map((s) => (
          <button
            key={s.key}
            type="button"
            className={styles.sq}
            data-filled={!s.isFuture && completions.has(s.day)}
            disabled={s.isFuture}
            onClick={() => onClickDay && onClickDay(s.day)}
            aria-label={s.day}
          />
        ))}
      </div>
    </div>
  );
}
