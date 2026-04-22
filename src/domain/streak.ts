import { addDays, dayKey, isWeekend, startOfWeek, type WeekStart } from './dates';
import type { HabitFrequency } from './frequency';

export function calculateStreak(
  freq: HabitFrequency,
  completions: readonly string[],
  today: Date,
  weekStart: WeekStart,
): number {
  const done = new Set(completions);

  if (freq.kind === 'daily') {
    return countConsecutive(done, today, 1, () => true);
  }

  if (freq.kind === 'weekdays') {
    return countConsecutive(done, today, 1, (d) => !isWeekend(d));
  }

  // weekly_n
  const n = freq.n;
  if (n <= 0) return 0;
  const currentWeekStart = startOfWeek(today, weekStart);
  const currentCount = countInRange(done, currentWeekStart, addDays(currentWeekStart, 6));
  let streak = currentCount >= n ? 1 : 0;

  let cursor = addDays(currentWeekStart, -7);
  while (true) {
    const count = countInRange(done, cursor, addDays(cursor, 6));
    if (count >= n) {
      streak += 1;
      cursor = addDays(cursor, -7);
    } else {
      break;
    }
  }
  return streak;
}

function countConsecutive(
  done: Set<string>,
  today: Date,
  graceForToday: 0 | 1,
  isQualifyingDay: (d: Date) => boolean,
): number {
  let streak = 0;
  let cursor = new Date(today);

  // Skip non-qualifying days at the start (e.g. weekends for 'weekdays').
  while (!isQualifyingDay(cursor)) cursor = addDays(cursor, -1);

  // Today: grace applies — if not done, don't break the streak but also don't count.
  if (done.has(dayKey(cursor))) {
    streak += 1;
  } else if (graceForToday === 0) {
    return 0;
  }
  cursor = addDays(cursor, -1);

  while (true) {
    while (!isQualifyingDay(cursor)) cursor = addDays(cursor, -1);
    if (done.has(dayKey(cursor))) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  return streak;
}

function countInRange(done: Set<string>, start: Date, end: Date): number {
  let count = 0;
  const endKey = dayKey(end);
  let cursor = new Date(start);
  while (dayKey(cursor) <= endKey) {
    if (done.has(dayKey(cursor))) count += 1;
    cursor = addDays(cursor, 1);
  }
  return count;
}
