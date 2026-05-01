import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavBar } from './components/nav-bar/nav-bar';
import { TodayScreen } from './screens/today/today';
import { StatsScreen } from './screens/stats/stats';
import { HistoryScreen } from './screens/history/history';
import { HabitFormSheet, type HabitDraft } from './components/habit-form-sheet/habit-form-sheet';
import { openDatabase } from './db/client';
import { runMigrations } from './db/migrations';
import { useHabits } from './hooks/use-habits';

function Placeholder({ name }: { name: string }) {
  return <div style={{ padding: 24 }}>{name} screen (coming next)</div>;
}

function uuidV4(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  // fallback
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function Shell() {
  const { habits, create, update, archive } = useHabits();
  const [sheet, setSheet] = useState<{ mode: 'create' } | { mode: 'edit'; habitId: string } | null>(null);

  const editingHabit = sheet?.mode === 'edit' ? habits.find((h) => h.id === sheet.habitId) : undefined;

  async function handleSave(draft: HabitDraft) {
    if (!sheet) return;
    if (sheet.mode === 'create') {
      const sortOrder = habits.length;
      await create({
        id: uuidV4(),
        name: draft.name,
        icon: draft.icon,
        colorKey: draft.colorKey,
        frequency: draft.frequency,
        sortOrder,
        archivedAt: null,
        createdAt: new Date().toISOString(),
      });
    } else if (editingHabit) {
      await update({
        ...editingHabit,
        name: draft.name,
        icon: draft.icon,
        colorKey: draft.colorKey,
        frequency: draft.frequency,
      });
    }
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/today" replace />} />
            <Route
              path="/today"
              element={
                <TodayScreen
                  onAddHabit={() => setSheet({ mode: 'create' })}
                  onEditHabit={(habitId) => setSheet({ mode: 'edit', habitId })}
                />
              }
            />
            <Route path="/stats" element={<StatsScreen />} />
            <Route path="/history" element={<HistoryScreen />} />
            <Route path="/profile" element={<Placeholder name="Profile" />} />
            <Route path="*" element={<Navigate to="/today" replace />} />
          </Routes>
        </main>
        <NavBar />
        <HabitFormSheet
          open={sheet !== null}
          mode={sheet?.mode === 'edit' ? 'edit' : 'create'}
          initial={editingHabit}
          onClose={() => setSheet(null)}
          onSave={handleSave}
          onArchive={editingHabit ? () => archive(editingHabit.id) : undefined}
        />
      </div>
    </BrowserRouter>
  );
}

export function App() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    (async () => {
      await openDatabase();
      await runMigrations();
      setReady(true);
    })();
  }, []);
  if (!ready) return <div className="app-shell" style={{ padding: 24 }}>Loading…</div>;
  return <Shell />;
}
