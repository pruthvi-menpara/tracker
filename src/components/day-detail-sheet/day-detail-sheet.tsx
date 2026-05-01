import { BottomSheet } from '../bottom-sheet/bottom-sheet';
import type { Habit } from '../../db/types';
import styles from './day-detail-sheet.module.css';

interface Props {
  open: boolean;
  day: string | null;
  habits: Habit[];
  doneHabitIds: Set<string>;
  onToggle: (habitId: string) => void;
  onClose: () => void;
}

export function DayDetailSheet({ open, day, habits, doneHabitIds, onToggle, onClose }: Props) {
  return (
    <BottomSheet open={open && day !== null} title={day ?? ''} onClose={onClose}>
      <div className={styles.list}>
        {habits.map((h) => {
          const on = doneHabitIds.has(h.id);
          return (
            <div key={h.id} className={styles.row} data-color={h.colorKey}>
              <div className={styles.icon}>{h.icon}</div>
              <div className={styles.name}>{h.name}</div>
              <button
                type="button"
                className={styles.toggle}
                data-on={on}
                onClick={() => onToggle(h.id)}
                aria-label={on ? `Unmark ${h.name}` : `Mark ${h.name}`}
              >
                <span className={styles.knob} />
              </button>
            </div>
          );
        })}
      </div>
    </BottomSheet>
  );
}
