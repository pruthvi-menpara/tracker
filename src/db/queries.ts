import { exec, query } from './client';
import { habitFromRow, habitToRow, type Habit, type HabitRow } from './types';

export async function listHabits(
  opts: { includeArchived?: boolean } = {},
): Promise<Habit[]> {
  const rows = await query<HabitRow>(
    opts.includeArchived
      ? 'SELECT * FROM habits ORDER BY sort_order ASC, created_at ASC'
      : 'SELECT * FROM habits WHERE archived_at IS NULL ORDER BY sort_order ASC, created_at ASC',
  );
  return rows.map(habitFromRow);
}

export async function insertHabit(habit: Habit): Promise<void> {
  const r = habitToRow(habit);
  await exec(
    `INSERT INTO habits
       (id, name, icon, color_key, frequency, frequency_n, sort_order, archived_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [r.id, r.name, r.icon, r.color_key, r.frequency, r.frequency_n, r.sort_order, r.archived_at, r.created_at],
  );
}

export async function updateHabit(habit: Habit): Promise<void> {
  const r = habitToRow(habit);
  await exec(
    `UPDATE habits
       SET name=?, icon=?, color_key=?, frequency=?, frequency_n=?, sort_order=?, archived_at=?
     WHERE id=?`,
    [r.name, r.icon, r.color_key, r.frequency, r.frequency_n, r.sort_order, r.archived_at, r.id],
  );
}

export async function archiveHabit(id: string): Promise<void> {
  await exec('UPDATE habits SET archived_at=? WHERE id=?', [new Date().toISOString(), id]);
}

export async function deleteHabitHard(id: string): Promise<void> {
  await exec('DELETE FROM habits WHERE id=?', [id]);
}

export async function toggleCompletion(
  habitId: string,
  day: string,
  force?: 'on' | 'off',
): Promise<void> {
  if (force === 'on') {
    await exec(
      'INSERT OR IGNORE INTO completions(habit_id, day, created_at) VALUES(?, ?, ?)',
      [habitId, day, new Date().toISOString()],
    );
    return;
  }
  if (force === 'off') {
    await exec('DELETE FROM completions WHERE habit_id=? AND day=?', [habitId, day]);
    return;
  }
  // Safe without tx(): the driver serializes ops and React toggles are user-paced,
  // so this SELECT-then-mutate pair cannot interleave with another toggle for the
  // same (habit, day). If multi-tab concurrency is ever introduced, wrap in tx().
  const existing = await query<{ day: string }>(
    'SELECT day FROM completions WHERE habit_id=? AND day=?',
    [habitId, day],
  );
  if (existing.length) {
    await exec('DELETE FROM completions WHERE habit_id=? AND day=?', [habitId, day]);
  } else {
    await exec(
      'INSERT INTO completions(habit_id, day, created_at) VALUES(?, ?, ?)',
      [habitId, day, new Date().toISOString()],
    );
  }
}

export async function listCompletionsForHabit(habitId: string): Promise<string[]> {
  const rows = await query<{ day: string }>(
    'SELECT day FROM completions WHERE habit_id=? ORDER BY day ASC',
    [habitId],
  );
  return rows.map((r) => r.day);
}

export async function listCompletionsForDay(day: string): Promise<string[]> {
  const rows = await query<{ habit_id: string }>(
    'SELECT habit_id FROM completions WHERE day=?',
    [day],
  );
  return rows.map((r) => r.habit_id);
}

export async function listCompletionsInRange(
  startDay: string,
  endDay: string,
): Promise<{ habitId: string; day: string }[]> {
  const rows = await query<{ habit_id: string; day: string }>(
    'SELECT habit_id, day FROM completions WHERE day BETWEEN ? AND ? ORDER BY day ASC',
    [startDay, endDay],
  );
  return rows.map((r) => ({ habitId: r.habit_id, day: r.day }));
}

export async function getSetting(key: string): Promise<string | null> {
  const rows = await query<{ value: string }>('SELECT value FROM settings WHERE key=?', [key]);
  return rows.length ? rows[0].value : null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await exec(
    'INSERT INTO settings(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [key, value],
  );
}
