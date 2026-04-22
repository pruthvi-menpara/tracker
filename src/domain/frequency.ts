import { isWeekend } from './dates';

export type HabitFrequency =
  | { kind: 'daily' }
  | { kind: 'weekdays' }
  | { kind: 'weekly_n'; n: number };

export function isRequiredDay(freq: HabitFrequency, date: Date): boolean {
  switch (freq.kind) {
    case 'daily':
      return true;
    case 'weekdays':
      return !isWeekend(date);
    case 'weekly_n':
      return false;
  }
}
