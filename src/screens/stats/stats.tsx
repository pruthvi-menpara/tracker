import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MonthCalendar } from '../../components/month-calendar/month-calendar';
import { DayDetailSheet } from '../../components/day-detail-sheet/day-detail-sheet';
import { useHabits } from '../../hooks/use-habits';
import { useSettings } from '../../hooks/use-settings';
import {
  listCompletionsInRange,
  listCompletionsForDay,
  toggleCompletion,
} from '../../db/queries';
import { calculateStreak } from '../../domain/streak';
import { dayKey, daysInMonth, weeksElapsedInMonth } from '../../domain/dates';
import styles from './stats.module.css';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function StatsScreen() {
  const navigate = useNavigate();
  const today = useMemo(() => new Date(), []);
  const { habits } = useHabits();
  const { settings } = useSettings();

  const [view, setView] = useState({ year: today.getFullYear(), monthIndex: today.getMonth() });

  const [completions, setCompletions] = useState<{ habitId: string; day: string }[]>([]);

  const monthStartKey = dayKey(new Date(view.year, view.monthIndex, 1));
  const monthEndKey = dayKey(new Date(view.year, view.monthIndex, daysInMonth(view.year, view.monthIndex)));

  useEffect(() => {
    listCompletionsInRange(monthStartKey, monthEndKey).then(setCompletions);
  }, [monthStartKey, monthEndKey]);

  const completionsByDay = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const c of completions) {
      if (!out[c.day]) out[c.day] = [];
      out[c.day].push(c.habitId);
    }
    return out;
  }, [completions]);

  const [daySheet, setDaySheet] = useState<string | null>(null);
  const [dayDone, setDayDone] = useState<Set<string>>(new Set());

  async function openDay(day: string) {
    setDaySheet(day);
    setDayDone(new Set(await listCompletionsForDay(day)));
  }

  async function toggleOnDay(habitId: string) {
    if (!daySheet) return;
    await toggleCompletion(habitId, daySheet);
    setDayDone((prev) => {
      const next = new Set(prev);
      if (next.has(habitId)) next.delete(habitId);
      else next.add(habitId);
      return next;
    });
    const fresh = await listCompletionsInRange(monthStartKey, monthEndKey);
    setCompletions(fresh);
  }

  function changeMonth(dir: -1 | 1) {
    setView((v) => {
      let m = v.monthIndex + dir;
      let y = v.year;
      if (m > 11) { m = 0; y += 1; }
      if (m < 0)  { m = 11; y -= 1; }
      return { year: y, monthIndex: m };
    });
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <div className={styles.topRow}>
          <button type="button" className={styles.arrow} onClick={() => navigate('/today')}>← Today</button>
          <div className={styles.monthNav}>
            <button type="button" className={styles.arrow} onClick={() => changeMonth(-1)}>‹</button>
            <span className={styles.monthTitle}>{MONTHS[view.monthIndex]} {view.year}</span>
            <button type="button" className={styles.arrow} onClick={() => changeMonth(1)}>›</button>
          </div>
          <span style={{ width: 48 }} />
        </div>
        <div className={styles.legend}>
          {habits.map((h) => (
            <div key={h.id} className={styles.legendItem} data-color={h.colorKey}>
              <span className={styles.legendDot} />
              {h.name}
            </div>
          ))}
        </div>
      </div>

      <MonthCalendar
        year={view.year}
        monthIndex={view.monthIndex}
        today={today}
        habits={habits}
        completionsByDay={completionsByDay}
        weekStartsOn={settings.weekStartsOn}
        onDayClick={openDay}
      />

      <div className={styles.streakRow}>
        {habits.map((h) => {
          const all = completions.filter((c) => c.habitId === h.id).map((c) => c.day);
          const streak = calculateStreak(h.frequency, all, today, settings.weekStartsOn);
          return (
            <div key={h.id} className={styles.streakPill} data-color={h.colorKey}>
              <div className={styles.streakIcon}>{h.icon}</div>
              <div>
                <div className={styles.streakNum}>{streak}</div>
                <div className={styles.streakDesc}>day streak</div>
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.summary}>
        {habits.map((h) => {
          const count = completions.filter((c) => c.habitId === h.id).length;
          const denom = monthDenominator(h, today, view, settings.weekStartsOn);
          const pct = denom > 0 ? Math.min(100, Math.round((count / denom) * 100)) : 0;
          return (
            <div key={h.id} className={styles.sumCard} data-color={h.colorKey}>
              <div className={styles.sumIcon}>{h.icon}</div>
              <div className={styles.sumVal}>{count}</div>
              <div className={styles.sumLbl}>this month</div>
              <div className={styles.sumBarWrap}><div className={styles.sumBar} style={{ width: `${pct}%` }} /></div>
            </div>
          );
        })}
      </div>

      <DayDetailSheet
        open={daySheet !== null}
        day={daySheet}
        habits={habits}
        doneHabitIds={dayDone}
        onToggle={toggleOnDay}
        onClose={() => setDaySheet(null)}
      />
    </div>
  );
}

function monthDenominator(
  habit: { frequency: import('../../domain/frequency').HabitFrequency },
  today: Date,
  view: { year: number; monthIndex: number },
  weekStart: 'mon' | 'sun',
): number {
  const isCurrent = view.year === today.getFullYear() && view.monthIndex === today.getMonth();
  const lastDay = isCurrent ? today.getDate() : daysInMonth(view.year, view.monthIndex);

  if (habit.frequency.kind === 'daily') return lastDay;

  if (habit.frequency.kind === 'weekdays') {
    let count = 0;
    for (let d = 1; d <= lastDay; d++) {
      const day = new Date(view.year, view.monthIndex, d).getDay();
      if (day !== 0 && day !== 6) count += 1;
    }
    return count;
  }

  const weeks = isCurrent
    ? weeksElapsedInMonth(today, weekStart)
    : daysInMonth(view.year, view.monthIndex) / 7;
  return Math.max(1, habit.frequency.n * weeks);
}
