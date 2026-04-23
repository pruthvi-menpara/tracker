import { describe, it, expect, beforeEach } from 'vitest';
import { exec, query } from './client';
import { runMigrations } from './migrations';

// NB: the tests run against a real sqlite-wasm in happy-dom. OPFS is not
// available there, so the client falls back to an in-memory DB (the worker's
// default). That's fine for behavioral tests of migrations.

async function dropAll() {
  await exec('DROP TABLE IF EXISTS completions');
  await exec('DROP TABLE IF EXISTS habits');
  await exec('DROP TABLE IF EXISTS settings');
}

describe('runMigrations', () => {
  beforeEach(async () => {
    await dropAll();
  });

  it('creates habits, completions, settings from empty', async () => {
    await runMigrations();
    const rows = await query<{ name: string }>(
      "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    );
    expect(rows.map((r) => r.name)).toEqual(['completions', 'habits', 'settings']);
  });

  it('is idempotent', async () => {
    await runMigrations();
    await runMigrations();
    const rows = await query<{ value: string }>(
      "SELECT value FROM settings WHERE key='schema_version'",
    );
    expect(rows).toHaveLength(1);
    expect(rows[0].value).toBe('1');
  });
});
