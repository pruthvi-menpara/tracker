import { addDays, dayKey, startOfWeek, type WeekStart } from '../../domain/dates';
import styles from './week-strip.module.css';

interface Props {
  today: Date;
  focalDay: string;
  weekStart: WeekStart;
  onSelect: (day: string) => void;
}

export function WeekStrip({ today, focalDay, weekStart, onSelect }: Props) {
  const start = startOfWeek(today, weekStart);
  const todayKey = dayKey(today);
  const labels = weekStart === 'mon'
    ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
    : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <div className={styles.strip}>
      {labels.map((label, i) => {
        const date = addDays(start, i);
        const key = dayKey(date);
        const state = key < todayKey ? 'past' : key === todayKey ? 'today' : 'future';
        const interactive = state !== 'future';
        return (
          <button
            key={key}
            type="button"
            className={styles.chip}
            data-state={state}
            data-focal={key === focalDay}
            disabled={!interactive}
            onClick={() => interactive && onSelect(key)}
          >
            <span className={styles.label}>{label}</span>
            <span className={styles.dot}>{date.getDate()}</span>
          </button>
        );
      })}
    </div>
  );
}
