import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavBar } from './components/nav-bar/nav-bar';
import { TodayScreen } from './screens/today/today';
import { openDatabase } from './db/client';
import { runMigrations } from './db/migrations';

function Placeholder({ name }: { name: string }) {
  return <div style={{ padding: 24 }}>{name} screen (coming next)</div>;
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
                  onAddHabit={() => alert('Add/Edit sheet lands in Task 19')}
                  onEditHabit={() => alert('Add/Edit sheet lands in Task 19')}
                />
              }
            />
            <Route path="/stats" element={<Placeholder name="Stats" />} />
            <Route path="/history" element={<Placeholder name="History" />} />
            <Route path="/profile" element={<Placeholder name="Profile" />} />
            <Route path="*" element={<Navigate to="/today" replace />} />
          </Routes>
        </main>
        <NavBar />
      </div>
    </BrowserRouter>
  );
}
