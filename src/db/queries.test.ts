import { describe, it, expect, beforeEach } from 'vitest';
import { exec } from './client';
import { runMigrations } from './migrations';
import {
  listHabits,
  insertHabit,
  updateHabit,
  archiveHabit,
  deleteHabitHard,
  toggleCompletion,
  listCompletionsForHabit,
  listCompletionsForDay,
  getSetting,
  setSetting,
} from './queries';
import type { Habit } from './types';

async function reset() {
  await exec('DROP TABLE IF EXISTS completions');
  await exec('DROP TABLE IF EXISTS habits');
  await exec('DROP TABLE IF EXISTS settings');
  await runMigrations();
}

function makeHabit(overrides: Partial<Habit> = {}): Habit {
  return {
    id: 'h1',
    name: 'Gym',
    icon: '💪',
    colorKey: 'green',
    frequency: { kind: 'daily' },
    sortOrder: 0,
    archivedAt: null,
    createdAt: '2026-04-21T10:00:00.000Z',
    ...overrides,
  };
}

describe('habits queries', () => {
  beforeEach(reset);

  it('insert + list returns the habit', async () => {
    await insertHabit(makeHabit());
    const habits = await listHabits();
    expect(habits).toHaveLength(1);
    expect(habits[0].name).toBe('Gym');
    expect(habits[0].frequency).toEqual({ kind: 'daily' });
  });

  it('insert weekly_n round-trips n', async () => {
    await insertHabit(makeHabit({ frequency: { kind: 'weekly_n', n: 4 } }));
    const [h] = await listHabits();
    expect(h.frequency).toEqual({ kind: 'weekly_n', n: 4 });
  });

  it('updateHabit changes fields', async () => {
    await insertHabit(makeHabit());
    await updateHabit({ ...makeHabit(), name: 'Workout', colorKey: 'teal' });
    const [h] = await listHabits();
    expect(h.name).toBe('Workout');
    expect(h.colorKey).toBe('teal');
  });

  it('archiveHabit sets archived_at and listHabits excludes archived by default', async () => {
    await insertHabit(makeHabit());
    await archiveHabit('h1');
    const active = await listHabits();
    expect(active).toHaveLength(0);
    const all = await listHabits({ includeArchived: true });
    expect(all).toHaveLength(1);
    expect(all[0].archivedAt).not.toBeNull();
  });

  it('deleteHabitHard cascades to completions', async () => {
    await insertHabit(makeHabit());
    await toggleCompletion('h1', '2026-04-21');
    await deleteHabitHard('h1');
    const completions = await listCompletionsForHabit('h1');
    expect(completions).toEqual([]);
  });
});

describe('completions queries', () => {
  beforeEach(async () => {
    await reset();
    await insertHabit(makeHabit());
  });

  it('toggleCompletion turns on, then off, idempotent', async () => {
    await toggleCompletion('h1', '2026-04-21');
    expect(await listCompletionsForHabit('h1')).toEqual(['2026-04-21']);
    await toggleCompletion('h1', '2026-04-21');
    expect(await listCompletionsForHabit('h1')).toEqual([]);
    // double-on is idempotent
    await toggleCompletion('h1', '2026-04-21');
    await toggleCompletion('h1', '2026-04-21', 'on');
    expect(await listCompletionsForHabit('h1')).toEqual(['2026-04-21']);
  });

  it('listCompletionsForDay returns per-habit ids', async () => {
    await insertHabit(makeHabit({ id: 'h2', name: 'Food' }));
    await toggleCompletion('h1', '2026-04-21');
    await toggleCompletion('h2', '2026-04-21');
    const ids = await listCompletionsForDay('2026-04-21');
    expect(ids.sort()).toEqual(['h1', 'h2']);
  });
});

describe('settings queries', () => {
  beforeEach(reset);

  it('round-trips a string value', async () => {
    await setSetting('user_name', 'Pruthvi');
    expect(await getSetting('user_name')).toBe('Pruthvi');
  });

  it('returns null when unset', async () => {
    expect(await getSetting('user_name')).toBeNull();
  });
});
