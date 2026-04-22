import type { ColorKey } from '../domain/colors';
import type { HabitFrequency } from '../domain/frequency';

export interface HabitRow {
  id: string;
  name: string;
  icon: string;
  color_key: ColorKey;
  frequency: 'daily' | 'weekdays' | 'weekly_n';
  frequency_n: number | null;
  sort_order: number;
  archived_at: string | null;
  created_at: string;
}

export interface Habit {
  id: string;
  name: string;
  icon: string;
  colorKey: ColorKey;
  frequency: HabitFrequency;
  sortOrder: number;
  archivedAt: string | null;
  createdAt: string;
}

export interface Completion {
  habitId: string;
  day: string; // YYYY-MM-DD
  createdAt: string;
}

export interface SettingsShape {
  userName: string | null;
  onboardedAt: string | null;
  theme: 'system' | 'light' | 'dark';
  weekStartsOn: 'mon' | 'sun';
  schemaVersion: number;
}

export function habitFromRow(row: HabitRow): Habit {
  const frequency: HabitFrequency =
    row.frequency === 'daily'
      ? { kind: 'daily' }
      : row.frequency === 'weekdays'
        ? { kind: 'weekdays' }
        : { kind: 'weekly_n', n: row.frequency_n ?? 1 };

  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    colorKey: row.color_key,
    frequency,
    sortOrder: row.sort_order,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
  };
}

export function habitToRow(h: Habit): HabitRow {
  return {
    id: h.id,
    name: h.name,
    icon: h.icon,
    color_key: h.colorKey,
    frequency: h.frequency.kind,
    frequency_n: h.frequency.kind === 'weekly_n' ? h.frequency.n : null,
    sort_order: h.sortOrder,
    archived_at: h.archivedAt,
    created_at: h.createdAt,
  };
}
