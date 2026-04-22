import { describe, it, expect } from 'vitest';
import { isRequiredDay, type HabitFrequency } from './frequency';

const daily: HabitFrequency = { kind: 'daily' };
const weekdays: HabitFrequency = { kind: 'weekdays' };
const weeklyN: HabitFrequency = { kind: 'weekly_n', n: 3 };

describe('isRequiredDay', () => {
  it('daily: every day is required', () => {
    for (let day = 0; day < 7; day++) {
      const d = new Date(2026, 3, 20 + day); // week of April 20 2026
      expect(isRequiredDay(daily, d)).toBe(true);
    }
  });

  it('weekdays: Mon–Fri required, Sat/Sun not', () => {
    expect(isRequiredDay(weekdays, new Date(2026, 3, 20))).toBe(true);  // Mon
    expect(isRequiredDay(weekdays, new Date(2026, 3, 24))).toBe(true);  // Fri
    expect(isRequiredDay(weekdays, new Date(2026, 3, 25))).toBe(false); // Sat
    expect(isRequiredDay(weekdays, new Date(2026, 3, 26))).toBe(false); // Sun
  });

  it('weekly_n: no single day is required', () => {
    for (let day = 0; day < 7; day++) {
      const d = new Date(2026, 3, 20 + day);
      expect(isRequiredDay(weeklyN, d)).toBe(false);
    }
  });
});
