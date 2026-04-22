import { describe, it, expect } from 'vitest';
import {
  dayKey,
  parseDayKey,
  addDays,
  startOfWeek,
  endOfWeek,
  daysInMonth,
  weeksElapsedInMonth,
  isWeekend,
} from './dates';

describe('dayKey', () => {
  it('formats a date as YYYY-MM-DD in local time', () => {
    const d = new Date(2026, 3, 21); // April 21, 2026
    expect(dayKey(d)).toBe('2026-04-21');
  });

  it('zero-pads single-digit months and days', () => {
    const d = new Date(2026, 0, 5); // Jan 5
    expect(dayKey(d)).toBe('2026-01-05');
  });
});

describe('parseDayKey', () => {
  it('parses a key back to a Date at local midnight', () => {
    const d = parseDayKey('2026-04-21');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(3);
    expect(d.getDate()).toBe(21);
    expect(d.getHours()).toBe(0);
  });
});

describe('addDays', () => {
  it('adds positive days', () => {
    expect(dayKey(addDays(new Date(2026, 3, 21), 3))).toBe('2026-04-24');
  });
  it('subtracts with negative days', () => {
    expect(dayKey(addDays(new Date(2026, 3, 21), -3))).toBe('2026-04-18');
  });
  it('crosses month boundaries', () => {
    expect(dayKey(addDays(new Date(2026, 3, 30), 2))).toBe('2026-05-02');
  });
});

describe('startOfWeek / endOfWeek', () => {
  // April 21 2026 is a Tuesday.
  it('returns Monday when week starts on Mon', () => {
    expect(dayKey(startOfWeek(new Date(2026, 3, 21), 'mon'))).toBe('2026-04-20');
    expect(dayKey(endOfWeek(new Date(2026, 3, 21), 'mon'))).toBe('2026-04-26');
  });
  it('returns Sunday when week starts on Sun', () => {
    expect(dayKey(startOfWeek(new Date(2026, 3, 21), 'sun'))).toBe('2026-04-19');
    expect(dayKey(endOfWeek(new Date(2026, 3, 21), 'sun'))).toBe('2026-04-25');
  });
  it('handles a Sunday input with Mon-start (previous Monday)', () => {
    expect(dayKey(startOfWeek(new Date(2026, 3, 19), 'mon'))).toBe('2026-04-13');
  });
});

describe('daysInMonth', () => {
  it('returns 30 for April 2026', () => {
    expect(daysInMonth(2026, 3)).toBe(30);
  });
  it('returns 29 for Feb 2024 (leap)', () => {
    expect(daysInMonth(2024, 1)).toBe(29);
  });
});

describe('weeksElapsedInMonth', () => {
  // On April 21 2026 (Tuesday, week-start Mon), three full weeks of April have ended
  // (ending Sun Apr 5, Sun Apr 12, Sun Apr 19) plus a partial current week (Mon 20 – today 21).
  it('counts whole + partial weeks of the current month', () => {
    expect(weeksElapsedInMonth(new Date(2026, 3, 21), 'mon')).toBeCloseTo(3 + 2 / 7, 2);
  });
});

describe('isWeekend', () => {
  it('detects Sat and Sun', () => {
    expect(isWeekend(new Date(2026, 3, 25))).toBe(true); // Sat
    expect(isWeekend(new Date(2026, 3, 26))).toBe(true); // Sun
    expect(isWeekend(new Date(2026, 3, 27))).toBe(false); // Mon
  });
});
