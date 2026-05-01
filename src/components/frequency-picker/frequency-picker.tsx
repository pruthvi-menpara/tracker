import { SegmentedControl } from '../segmented-control/segmented-control';
import type { HabitFrequency } from '../../domain/frequency';
import styles from './frequency-picker.module.css';

type Kind = 'daily' | 'weekdays' | 'weekly_n';

interface Props {
  value: HabitFrequency;
  onChange: (freq: HabitFrequency) => void;
}

export function FrequencyPicker({ value, onChange }: Props) {
  const kind: Kind = value.kind;

  function selectKind(k: Kind) {
    if (k === 'daily') onChange({ kind: 'daily' });
    else if (k === 'weekdays') onChange({ kind: 'weekdays' });
    else onChange({ kind: 'weekly_n', n: value.kind === 'weekly_n' ? value.n : 3 });
  }

  function setN(n: number) {
    const clamped = Math.max(1, Math.min(7, n));
    onChange({ kind: 'weekly_n', n: clamped });
  }

  return (
    <div className={styles.wrap}>
      <SegmentedControl<Kind>
        value={kind}
        onChange={selectKind}
        options={[
          { value: 'daily', label: 'Every day' },
          { value: 'weekdays', label: 'Weekdays' },
          { value: 'weekly_n', label: '× per week' },
        ]}
      />
      {value.kind === 'weekly_n' && (
        <div className={styles.stepper}>
          <button type="button" className={styles.stepperBtn} onClick={() => setN(value.n - 1)} aria-label="Decrease">−</button>
          <div className={styles.stepperVal}>{value.n}× per week</div>
          <button type="button" className={styles.stepperBtn} onClick={() => setN(value.n + 1)} aria-label="Increase">+</button>
        </div>
      )}
    </div>
  );
}
