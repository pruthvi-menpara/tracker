export type WeekStart = 'mon' | 'sun';

export function dayKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}

export function startOfWeek(d: Date, weekStart: WeekStart): Date {
  const day = d.getDay(); // 0 = Sunday … 6 = Saturday
  const offset = weekStart === 'mon' ? (day === 0 ? 6 : day - 1) : day;
  return addDays(new Date(d.getFullYear(), d.getMonth(), d.getDate()), -offset);
}

export function endOfWeek(d: Date, weekStart: WeekStart): Date {
  return addDays(startOfWeek(d, weekStart), 6);
}

export function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function weeksElapsedInMonth(today: Date, weekStart: WeekStart): number {
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const firstWeekStart = startOfWeek(monthStart, weekStart);
  const msPerDay = 86_400_000;
  const daysSince = Math.floor((today.getTime() - firstWeekStart.getTime()) / msPerDay) + 1;
  return daysSince / 7;
}

export function isWeekend(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}
