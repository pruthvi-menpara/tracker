import { describe, it, expect } from 'vitest';
import { calculateStreak } from './streak';
import type { HabitFrequency } from './frequency';

const daily: HabitFrequency = { kind: 'daily' };
const weekdays: HabitFrequency = { kind: 'weekdays' };
const weeklyN = (n: number): HabitFrequency => ({ kind: 'weekly_n', n });

describe('calculateStreak — daily', () => {
  it('is 0 with no completions', () => {
    const today = new Date(2026, 3, 21);
    expect(calculateStreak(daily, [], today, 'mon')).toBe(0);
  });

  it('is 1 when today is completed', () => {
    const today = new Date(2026, 3, 21);
    expect(calculateStreak(daily, ['2026-04-21'], today, 'mon')).toBe(1);
  });

  it('counts consecutive past days', () => {
    const today = new Date(2026, 3, 21);
    const completions = ['2026-04-19', '2026-04-20', '2026-04-21'];
    expect(calculateStreak(daily, completions, today, 'mon')).toBe(3);
  });

  it('breaks on a past gap', () => {
    const today = new Date(2026, 3, 21);
    const completions = ['2026-04-18', '2026-04-20', '2026-04-21'];
    expect(calculateStreak(daily, completions, today, 'mon')).toBe(2);
  });

  it('grace: missing today does not break a past streak', () => {
    const today = new Date(2026, 3, 21);
    const completions = ['2026-04-19', '2026-04-20'];
    expect(calculateStreak(daily, completions, today, 'mon')).toBe(2);
  });
});

describe('calculateStreak — weekdays', () => {
  it('skips weekends when walking backwards', () => {
    const today = new Date(2026, 3, 20); // Mon
    // Completed Fri Apr 17 and Mon Apr 20. Weekend in between doesn't count.
    const completions = ['2026-04-17', '2026-04-20'];
    expect(calculateStreak(weekdays, completions, today, 'mon')).toBe(2);
  });

  it('weekend bonus does not extend streak', () => {
    const today = new Date(2026, 3, 20); // Mon
    // Completed Sat + Mon; no Fri. Streak is just today (1).
    const completions = ['2026-04-18', '2026-04-20'];
    expect(calculateStreak(weekdays, completions, today, 'mon')).toBe(1);
  });

  it('grace for today on a weekday', () => {
    const today = new Date(2026, 3, 21); // Tue
    // Mon completed; today not yet.
    const completions = ['2026-04-20'];
    expect(calculateStreak(weekdays, completions, today, 'mon')).toBe(1);
  });

  it('when today is a weekend, streak reflects past weekdays', () => {
    const today = new Date(2026, 3, 25); // Sat
    const completions = ['2026-04-23', '2026-04-24']; // Thu + Fri
    expect(calculateStreak(weekdays, completions, today, 'mon')).toBe(2);
  });
});

describe('calculateStreak — weekly_n', () => {
  it('is 0 on a fresh week with no completions', () => {
    const today = new Date(2026, 3, 21);
    expect(calculateStreak(weeklyN(3), [], today, 'mon')).toBe(0);
  });

  it('current week in progress but below target is not a streak-breaker', () => {
    const today = new Date(2026, 3, 22); // Wed
    // Past week (Apr 13–19) hit target of 3; current week only 1 so far.
    const completions = [
      '2026-04-13', '2026-04-15', '2026-04-17', // past week: 3 ✓
      '2026-04-20',                              // current week: 1
    ];
    expect(calculateStreak(weeklyN(3), completions, today, 'mon')).toBe(1);
  });

  it('current week on-target adds +1', () => {
    const today = new Date(2026, 3, 22);
    const completions = [
      '2026-04-13', '2026-04-15', '2026-04-17',
      '2026-04-20', '2026-04-21', '2026-04-22',
    ];
    expect(calculateStreak(weeklyN(3), completions, today, 'mon')).toBe(2);
  });

  it('breaks on a past week that missed target', () => {
    const today = new Date(2026, 3, 22);
    const completions = [
      '2026-04-06', '2026-04-07', '2026-04-08', // two weeks ago: 3 ✓
      '2026-04-13',                              // last week: 1 ✗
      '2026-04-20', '2026-04-21', '2026-04-22',  // current: 3 ✓
    ];
    expect(calculateStreak(weeklyN(3), completions, today, 'mon')).toBe(1);
  });

  it('returns 0 (no infinite loop) when n is 0 or negative', () => {
    const today = new Date(2026, 3, 22);
    const completions = ['2026-04-20', '2026-04-21', '2026-04-22'];
    expect(calculateStreak(weeklyN(0), completions, today, 'mon')).toBe(0);
    expect(calculateStreak(weeklyN(-1), completions, today, 'mon')).toBe(0);
  });
});
