import { exec, query } from './client';

const TARGET_VERSION = 1;

async function ensureSettingsTable(): Promise<void> {
  await exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `);
}

async function currentVersion(): Promise<number> {
  await ensureSettingsTable();
  const rows = await query<{ value: string }>(
    "SELECT value FROM settings WHERE key='schema_version'",
  );
  return rows.length ? Number(rows[0].value) : 0;
}

async function applyV1(): Promise<void> {
  await exec(`
    CREATE TABLE IF NOT EXISTS habits (
      id           TEXT PRIMARY KEY,
      name         TEXT NOT NULL,
      icon         TEXT NOT NULL,
      color_key    TEXT NOT NULL,
      frequency    TEXT NOT NULL,
      frequency_n  INTEGER,
      sort_order   INTEGER NOT NULL,
      archived_at  TEXT,
      created_at   TEXT NOT NULL
    )
  `);
  await exec(`
    CREATE TABLE IF NOT EXISTS completions (
      habit_id   TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
      day        TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (habit_id, day)
    )
  `);
  await exec('CREATE INDEX IF NOT EXISTS idx_completions_day ON completions(day)');
}

export async function runMigrations(): Promise<void> {
  const version = await currentVersion();
  if (version < 1) await applyV1();

  await exec(
    "INSERT INTO settings(key, value) VALUES('schema_version', ?) " +
      'ON CONFLICT(key) DO UPDATE SET value=excluded.value',
    [String(TARGET_VERSION)],
  );
}
