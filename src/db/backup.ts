import { exec, query, tx } from './client';
import { runMigrations } from './migrations';
import type { HabitRow } from './types';

interface Backup {
  version: 1;
  exportedAt: string;
  habits: HabitRow[];
  completions: { habit_id: string; day: string; created_at: string }[];
  settings: { key: string; value: string }[];
}

export async function exportAll(): Promise<Blob> {
  const habits = await query<HabitRow>('SELECT * FROM habits');
  const completions = await query<{ habit_id: string; day: string; created_at: string }>(
    'SELECT habit_id, day, created_at FROM completions',
  );
  const settings = await query<{ key: string; value: string }>(
    'SELECT key, value FROM settings',
  );
  const backup: Backup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    habits,
    completions,
    settings,
  };
  return new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
}

export async function importAll(backup: unknown): Promise<void> {
  if (!isBackup(backup)) throw new Error('Invalid backup file.');
  await tx(async () => {
    await exec('DELETE FROM completions');
    await exec('DELETE FROM habits');
    await exec('DELETE FROM settings');
    for (const h of backup.habits) {
      await exec(
        'INSERT INTO habits(id, name, icon, color_key, frequency, frequency_n, sort_order, archived_at, created_at) VALUES(?,?,?,?,?,?,?,?,?)',
        [h.id, h.name, h.icon, h.color_key, h.frequency, h.frequency_n, h.sort_order, h.archived_at, h.created_at],
      );
    }
    for (const c of backup.completions) {
      await exec(
        'INSERT INTO completions(habit_id, day, created_at) VALUES(?,?,?)',
        [c.habit_id, c.day, c.created_at],
      );
    }
    for (const s of backup.settings) {
      await exec('INSERT INTO settings(key, value) VALUES(?,?)', [s.key, s.value]);
    }
  });
}

export async function resetAll(): Promise<void> {
  await tx(async () => {
    await exec('DROP TABLE IF EXISTS completions');
    await exec('DROP TABLE IF EXISTS habits');
    await exec('DROP TABLE IF EXISTS settings');
  });
  await runMigrations();
}

function isBackup(value: unknown): value is Backup {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    v.version === 1 &&
    Array.isArray(v.habits) &&
    Array.isArray(v.completions) &&
    Array.isArray(v.settings)
  );
}
