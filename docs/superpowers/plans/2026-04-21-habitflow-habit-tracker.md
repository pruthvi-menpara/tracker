# HabitFlow Habit Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build HabitFlow, a local-first mobile PWA for tracking daily habits with frequency-aware streaks, deployed to Vercel with SQLite-in-the-browser persistence.

**Architecture:** Static-site SPA (Vite + React + TypeScript) deployed to Vercel, with all user data stored in a browser-resident SQLite database via `@sqlite.org/sqlite-wasm` running in a Web Worker (OPFS-SAH-Pool VFS). The app is installable via "Add to Home Screen"; there is no server, no account, no sync.

**Tech Stack:** Vite 5, React 18, TypeScript 5, react-router 6, @sqlite.org/sqlite-wasm, vite-plugin-pwa, Vitest, @testing-library/react, happy-dom, lucide-react.

**Spec:** `docs/superpowers/specs/2026-04-21-habitflow-habit-tracker-design.md`

---

## File structure

**Config / root:**
- `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `vitest.config.ts`
- `index.html`, `vercel.json`, `.gitignore`
- `public/` — static assets, PWA icons

**Source (`src/`):**
- `main.tsx` — React entry, registers SW, mounts `<App />`
- `app.tsx` — router + shell
- `db/worker.ts` — sqlite-wasm worker entry
- `db/client.ts` — main-thread API wrapping the Worker1 Promiser
- `db/schema.sql` — CREATE TABLE statements
- `db/migrations.ts` — versioned migration runner
- `db/queries.ts` — typed query functions
- `db/types.ts` — Habit, Completion, Settings row shapes
- `domain/dates.ts` — day keys, week boundaries, month math
- `domain/frequency.ts` — required-day predicate, per-frequency logic
- `domain/streak.ts` — streak calculation
- `domain/colors.ts` — color-key palette mapping
- `hooks/use-habits.ts`, `hooks/use-completions.ts`, `hooks/use-settings.ts`
- `components/bottom-sheet/`, `components/segmented-control/`, `components/confirm-dialog/`
- `components/nav-bar/`, `components/week-strip/`, `components/habit-card/`
- `components/month-calendar/`, `components/emoji-picker/`, `components/color-picker/`
- `components/frequency-picker/`, `components/habit-form-sheet/`, `components/day-detail-sheet/`
- `components/heatmap/`
- `screens/today/`, `screens/stats/`, `screens/history/`, `screens/profile/`, `screens/onboarding/`
- `styles/tokens.css`, `styles/globals.css`
- `assets/icon.svg`

**Tests (`src/**/*.test.ts(x)`):** colocated next to implementation files.

---

## Task 1: Project scaffold, git init, Vite + React + TS

**Files:**
- Create: `package.json`, `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `index.html`, `.gitignore`, `src/main.tsx`, `src/app.tsx`

- [ ] **Step 1: Initialize git at the project root**

```bash
cd /Users/pruthvimenpara/Drive/Projects/learning/Tracker
git init
git branch -M main
```

- [ ] **Step 2: Write `.gitignore`**

```
node_modules/
dist/
dist-ssr/
coverage/
.DS_Store
*.local
.vscode/*
!.vscode/extensions.json
.idea/
.vercel/
```

- [ ] **Step 3: Write `package.json`**

```json
{
  "name": "habitflow",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc -b --noEmit"
  },
  "dependencies": {
    "@sqlite.org/sqlite-wasm": "^3.46.0-build3",
    "lucide-react": "^0.441.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-router-dom": "^6.26.2"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.5.0",
    "@testing-library/react": "^16.0.1",
    "@testing-library/user-event": "^14.5.2",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "happy-dom": "^15.7.4",
    "typescript": "^5.5.4",
    "vite": "^5.4.6",
    "vite-plugin-pwa": "^0.20.5",
    "vitest": "^2.1.1"
  }
}
```

- [ ] **Step 4: Write `tsconfig.json`**

```json
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

- [ ] **Step 5: Write `tsconfig.app.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable", "WebWorker"],
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "skipLibCheck": true,
    "allowImportingTsExtensions": false,
    "resolveJsonModule": true,
    "types": ["vite/client", "vitest/globals"]
  },
  "include": ["src"]
}
```

- [ ] **Step 6: Write `tsconfig.node.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "skipLibCheck": true,
    "types": ["node"]
  },
  "include": ["vite.config.ts", "vitest.config.ts"]
}
```

- [ ] **Step 7: Write `vite.config.ts`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    headers: {
      // Required so OPFS-SAH-Pool can use SharedArrayBuffer where available.
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
});
```

- [ ] **Step 8: Write `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#1D9E75" />
    <link rel="icon" type="image/svg+xml" href="/icon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon-180.png" />
    <link rel="apple-touch-icon" sizes="120x120" href="/apple-touch-icon-120.png" />
    <title>HabitFlow</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 9: Write `src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './app';
import './styles/tokens.css';
import './styles/globals.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

- [ ] **Step 10: Write `src/app.tsx`**

```tsx
export function App() {
  return <div>HabitFlow</div>;
}
```

- [ ] **Step 11: Create empty stylesheet stubs so main.tsx imports resolve**

Create `src/styles/tokens.css` containing only `/* filled in Task 2 */` and `src/styles/globals.css` containing only `/* filled in Task 2 */`.

- [ ] **Step 12: Install and verify dev server starts**

```bash
npm install
npm run dev
```

Expected: Vite prints a local URL; opening it shows "HabitFlow". Ctrl-C to stop.

- [ ] **Step 13: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exit code 0, no output.

- [ ] **Step 14: Commit**

```bash
git add .
git commit -m "chore: scaffold vite + react + typescript"
```

---

## Task 2: Port design tokens and global styles

**Files:**
- Modify: `src/styles/tokens.css`, `src/styles/globals.css`

- [ ] **Step 1: Write `src/styles/tokens.css`** (ported from `docs/habitflow_design_system.html`)

```css
:root {
  /* Green (primary) */
  --green-50:  #E1F5EE;
  --green-100: #9FE1CB;
  --green-200: #5DCAA5;
  --green-400: #1D9E75;
  --green-600: #0F6E56;
  --green-800: #085041;
  --green-900: #04342C;

  /* Amber */
  --amber-50:  #FAEEDA;
  --amber-100: #FAC775;
  --amber-200: #EF9F27;
  --amber-400: #BA7517;
  --amber-600: #854F0B;

  /* Warm gray */
  --gray-50:  #F7F6F2;
  --gray-100: #EDEBE5;
  --gray-200: #D3D1C7;
  --gray-400: #888780;
  --gray-600: #5F5E5A;
  --gray-800: #2C2C2A;
  --gray-900: #1A1A18;

  /* Accents */
  --blue-50:  #E6F1FB; --blue-200: #85B7EB; --blue-400: #378ADD; --blue-600: #185FA5;
  --red-50:   #FCEBEB; --red-200:  #F09595; --red-400:  #E24B4A; --red-600:  #A32D2D;
  --coral-50: #FAECE7; --coral-200:#F0997B; --coral-400:#D85A30; --coral-600:#993C1D;
  --teal-50:  #E1F5EE; --teal-400: #1D9E75; --teal-600: #0F6E56;

  /* Surfaces */
  --bg-app: #f0efeb;
  --bg-card: #ffffff;
  --bg-subtle: #f5f4f0;
  --border-subtle: #e8e6e1;

  /* Typography */
  --font-sans: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif;
  --font-mono: 'SF Mono', 'Fira Code', monospace;

  /* Radii */
  --radius-sm: 6px;
  --radius-md: 10px;
  --radius-lg: 14px;
  --radius-xl: 20px;
  --radius-full: 9999px;

  /* Shadows */
  --shadow-sm: 0 1px 3px rgba(0,0,0,.07), 0 1px 2px rgba(0,0,0,.04);
  --shadow-md: 0 4px 12px rgba(0,0,0,.08), 0 2px 4px rgba(0,0,0,.05);
  --shadow-lg: 0 10px 28px rgba(0,0,0,.10), 0 4px 8px rgba(0,0,0,.06);
}

/* Color-key → surface mapping used by HabitCard / icon tints */
[data-color="green"] { --habit-color: var(--green-400); --habit-tint: var(--green-50); --habit-strong: var(--green-600); }
[data-color="amber"] { --habit-color: var(--amber-200); --habit-tint: var(--amber-50); --habit-strong: var(--amber-400); }
[data-color="coral"] { --habit-color: var(--coral-400); --habit-tint: var(--coral-50); --habit-strong: var(--coral-600); }
[data-color="blue"]  { --habit-color: var(--blue-400);  --habit-tint: var(--blue-50);  --habit-strong: var(--blue-600); }
[data-color="red"]   { --habit-color: var(--red-400);   --habit-tint: var(--red-50);   --habit-strong: var(--red-600); }
[data-color="teal"]  { --habit-color: var(--teal-400);  --habit-tint: var(--teal-50);  --habit-strong: var(--teal-600); }
```

- [ ] **Step 2: Write `src/styles/globals.css`**

```css
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

html, body, #root { min-height: 100%; height: 100%; }

body {
  font-family: var(--font-sans);
  background: var(--bg-app);
  color: var(--gray-900);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

button { font-family: inherit; cursor: pointer; }

a { color: var(--green-600); text-decoration: none; }

:focus-visible { outline: 2px solid var(--green-400); outline-offset: 2px; border-radius: 4px; }

input, select, textarea {
  font-family: inherit;
  font-size: 16px; /* iOS: prevent auto-zoom on focus */
}

/* Mobile-first app shell: a phone-width viewport centered on larger screens */
.app-shell {
  max-width: 480px;
  margin: 0 auto;
  min-height: 100dvh;
  background: var(--bg-card);
  display: flex;
  flex-direction: column;
  position: relative;
  padding-bottom: env(safe-area-inset-bottom);
}
```

- [ ] **Step 3: Verify dev server still renders**

```bash
npm run dev
```

Expected: page renders on the off-white app background.

- [ ] **Step 4: Commit**

```bash
git add src/styles/
git commit -m "feat(styles): port design system tokens and global styles"
```

---

## Task 3: Vitest configuration + smoke test

**Files:**
- Create: `vitest.config.ts`, `src/test/setup.ts`, `src/smoke.test.ts`

- [ ] **Step 1: Write `vitest.config.ts`**

```ts
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
```

- [ ] **Step 2: Write `src/test/setup.ts`**

```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 3: Write `src/smoke.test.ts`**

```ts
import { describe, it, expect } from 'vitest';

describe('smoke', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 4: Run the test**

```bash
npm test
```

Expected: 1 test passes.

- [ ] **Step 5: Commit**

```bash
git add vitest.config.ts src/test/ src/smoke.test.ts
git commit -m "chore(test): configure vitest + happy-dom"
```

---

## Task 4: Domain — dates

**Files:**
- Create: `src/domain/dates.ts`, `src/domain/dates.test.ts`

- [ ] **Step 1: Write the failing test `src/domain/dates.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import {
  dayKey,
  parseDayKey,
  addDays,
  startOfWeek,
  endOfWeek,
  daysInMonth,
  weeksElapsedInMonth,
  isWeekend,
} from './dates';

describe('dayKey', () => {
  it('formats a date as YYYY-MM-DD in local time', () => {
    const d = new Date(2026, 3, 21); // April 21, 2026
    expect(dayKey(d)).toBe('2026-04-21');
  });

  it('zero-pads single-digit months and days', () => {
    const d = new Date(2026, 0, 5); // Jan 5
    expect(dayKey(d)).toBe('2026-01-05');
  });
});

describe('parseDayKey', () => {
  it('parses a key back to a Date at local midnight', () => {
    const d = parseDayKey('2026-04-21');
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(3);
    expect(d.getDate()).toBe(21);
    expect(d.getHours()).toBe(0);
  });
});

describe('addDays', () => {
  it('adds positive days', () => {
    expect(dayKey(addDays(new Date(2026, 3, 21), 3))).toBe('2026-04-24');
  });
  it('subtracts with negative days', () => {
    expect(dayKey(addDays(new Date(2026, 3, 21), -3))).toBe('2026-04-18');
  });
  it('crosses month boundaries', () => {
    expect(dayKey(addDays(new Date(2026, 3, 30), 2))).toBe('2026-05-02');
  });
});

describe('startOfWeek / endOfWeek', () => {
  // April 21 2026 is a Tuesday.
  it('returns Monday when week starts on Mon', () => {
    expect(dayKey(startOfWeek(new Date(2026, 3, 21), 'mon'))).toBe('2026-04-20');
    expect(dayKey(endOfWeek(new Date(2026, 3, 21), 'mon'))).toBe('2026-04-26');
  });
  it('returns Sunday when week starts on Sun', () => {
    expect(dayKey(startOfWeek(new Date(2026, 3, 21), 'sun'))).toBe('2026-04-19');
    expect(dayKey(endOfWeek(new Date(2026, 3, 21), 'sun'))).toBe('2026-04-25');
  });
  it('handles a Sunday input with Mon-start (previous Monday)', () => {
    expect(dayKey(startOfWeek(new Date(2026, 3, 19), 'mon'))).toBe('2026-04-13');
  });
});

describe('daysInMonth', () => {
  it('returns 30 for April 2026', () => {
    expect(daysInMonth(2026, 3)).toBe(30);
  });
  it('returns 29 for Feb 2024 (leap)', () => {
    expect(daysInMonth(2024, 1)).toBe(29);
  });
});

describe('weeksElapsedInMonth', () => {
  // On April 21 2026 (Tuesday, week-start Mon), three full weeks of April have ended
  // (ending Sun Apr 5, Sun Apr 12, Sun Apr 19) plus a partial current week (Mon 20 – today 21).
  it('counts whole + partial weeks of the current month', () => {
    expect(weeksElapsedInMonth(new Date(2026, 3, 21), 'mon')).toBeCloseTo(3 + 2 / 7, 2);
  });
});

describe('isWeekend', () => {
  it('detects Sat and Sun', () => {
    expect(isWeekend(new Date(2026, 3, 25))).toBe(true); // Sat
    expect(isWeekend(new Date(2026, 3, 26))).toBe(true); // Sun
    expect(isWeekend(new Date(2026, 3, 27))).toBe(false); // Mon
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

```bash
npm test -- dates
```

Expected: FAIL — module `./dates` not found.

- [ ] **Step 3: Implement `src/domain/dates.ts`**

```ts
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
  const daysSince = Math.floor((today.getTime() - firstWeekStart.getTime()) / msPerDay);
  return daysSince / 7;
}

export function isWeekend(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6;
}
```

- [ ] **Step 4: Run the test to verify it passes**

```bash
npm test -- dates
```

Expected: all 10 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/domain/dates.ts src/domain/dates.test.ts
git commit -m "feat(domain): date helpers"
```

---

## Task 5: Domain — frequency

**Files:**
- Create: `src/domain/frequency.ts`, `src/domain/frequency.test.ts`

- [ ] **Step 1: Write the failing test `src/domain/frequency.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { isRequiredDay, type HabitFrequency } from './frequency';

const daily: HabitFrequency = { kind: 'daily' };
const weekdays: HabitFrequency = { kind: 'weekdays' };
const weeklyN: HabitFrequency = { kind: 'weekly_n', n: 3 };

describe('isRequiredDay', () => {
  it('daily: every day is required', () => {
    for (let day = 0; day < 7; day++) {
      const d = new Date(2026, 3, 20 + day); // week of April 20 2026
      expect(isRequiredDay(daily, d)).toBe(true);
    }
  });

  it('weekdays: Mon–Fri required, Sat/Sun not', () => {
    expect(isRequiredDay(weekdays, new Date(2026, 3, 20))).toBe(true);  // Mon
    expect(isRequiredDay(weekdays, new Date(2026, 3, 24))).toBe(true);  // Fri
    expect(isRequiredDay(weekdays, new Date(2026, 3, 25))).toBe(false); // Sat
    expect(isRequiredDay(weekdays, new Date(2026, 3, 26))).toBe(false); // Sun
  });

  it('weekly_n: no single day is required', () => {
    for (let day = 0; day < 7; day++) {
      const d = new Date(2026, 3, 20 + day);
      expect(isRequiredDay(weeklyN, d)).toBe(false);
    }
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- frequency
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/domain/frequency.ts`**

```ts
import { isWeekend } from './dates';

export type HabitFrequency =
  | { kind: 'daily' }
  | { kind: 'weekdays' }
  | { kind: 'weekly_n'; n: number };

export function isRequiredDay(freq: HabitFrequency, date: Date): boolean {
  switch (freq.kind) {
    case 'daily':
      return true;
    case 'weekdays':
      return !isWeekend(date);
    case 'weekly_n':
      return false;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- frequency
```

Expected: 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/domain/frequency.ts src/domain/frequency.test.ts
git commit -m "feat(domain): frequency required-day predicate"
```

---

## Task 6: Domain — streak

**Files:**
- Create: `src/domain/streak.ts`, `src/domain/streak.test.ts`

- [ ] **Step 1: Write the failing test `src/domain/streak.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { calculateStreak } from './streak';
import type { HabitFrequency } from './frequency';

const daily: HabitFrequency = { kind: 'daily' };
const weekdays: HabitFrequency = { kind: 'weekdays' };
const weeklyN = (n: number): HabitFrequency => ({ kind: 'weekly_n', n });

describe('calculateStreak — daily', () => {
  it('is 0 with no completions', () => {
    const today = new Date(2026, 3, 21);
    expect(calculateStreak(daily, [], today, 'mon')).toBe(0);
  });

  it('is 1 when today is completed', () => {
    const today = new Date(2026, 3, 21);
    expect(calculateStreak(daily, ['2026-04-21'], today, 'mon')).toBe(1);
  });

  it('counts consecutive past days', () => {
    const today = new Date(2026, 3, 21);
    const completions = ['2026-04-19', '2026-04-20', '2026-04-21'];
    expect(calculateStreak(daily, completions, today, 'mon')).toBe(3);
  });

  it('breaks on a past gap', () => {
    const today = new Date(2026, 3, 21);
    const completions = ['2026-04-18', '2026-04-20', '2026-04-21'];
    expect(calculateStreak(daily, completions, today, 'mon')).toBe(2);
  });

  it('grace: missing today does not break a past streak', () => {
    const today = new Date(2026, 3, 21);
    const completions = ['2026-04-19', '2026-04-20'];
    expect(calculateStreak(daily, completions, today, 'mon')).toBe(2);
  });
});

describe('calculateStreak — weekdays', () => {
  it('skips weekends when walking backwards', () => {
    const today = new Date(2026, 3, 20); // Mon
    // Completed Fri Apr 17 and Mon Apr 20. Weekend in between doesn't count.
    const completions = ['2026-04-17', '2026-04-20'];
    expect(calculateStreak(weekdays, completions, today, 'mon')).toBe(2);
  });

  it('weekend bonus does not extend streak', () => {
    const today = new Date(2026, 3, 20); // Mon
    // Completed Sat + Mon; no Fri. Streak is just today (1).
    const completions = ['2026-04-18', '2026-04-20'];
    expect(calculateStreak(weekdays, completions, today, 'mon')).toBe(1);
  });

  it('grace for today on a weekday', () => {
    const today = new Date(2026, 3, 21); // Tue
    // Mon completed; today not yet.
    const completions = ['2026-04-20'];
    expect(calculateStreak(weekdays, completions, today, 'mon')).toBe(1);
  });

  it('when today is a weekend, streak reflects past weekdays', () => {
    const today = new Date(2026, 3, 25); // Sat
    const completions = ['2026-04-23', '2026-04-24']; // Thu + Fri
    expect(calculateStreak(weekdays, completions, today, 'mon')).toBe(2);
  });
});

describe('calculateStreak — weekly_n', () => {
  it('is 0 on a fresh week with no completions', () => {
    const today = new Date(2026, 3, 21);
    expect(calculateStreak(weeklyN(3), [], today, 'mon')).toBe(0);
  });

  it('current week in progress but below target is not a streak-breaker', () => {
    const today = new Date(2026, 3, 22); // Wed
    // Past week (Apr 13–19) hit target of 3; current week only 1 so far.
    const completions = [
      '2026-04-13', '2026-04-15', '2026-04-17', // past week: 3 ✓
      '2026-04-20',                              // current week: 1
    ];
    expect(calculateStreak(weeklyN(3), completions, today, 'mon')).toBe(1);
  });

  it('current week on-target adds +1', () => {
    const today = new Date(2026, 3, 22);
    const completions = [
      '2026-04-13', '2026-04-15', '2026-04-17',
      '2026-04-20', '2026-04-21', '2026-04-22',
    ];
    expect(calculateStreak(weeklyN(3), completions, today, 'mon')).toBe(2);
  });

  it('breaks on a past week that missed target', () => {
    const today = new Date(2026, 3, 22);
    const completions = [
      '2026-04-06', '2026-04-07', '2026-04-08', // two weeks ago: 3 ✓
      '2026-04-13',                              // last week: 1 ✗
      '2026-04-20', '2026-04-21', '2026-04-22',  // current: 3 ✓
    ];
    expect(calculateStreak(weeklyN(3), completions, today, 'mon')).toBe(1);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- streak
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/domain/streak.ts`**

```ts
import { addDays, dayKey, isWeekend, startOfWeek, type WeekStart } from './dates';
import type { HabitFrequency } from './frequency';

export function calculateStreak(
  freq: HabitFrequency,
  completions: readonly string[],
  today: Date,
  weekStart: WeekStart,
): number {
  const done = new Set(completions);

  if (freq.kind === 'daily') {
    return countConsecutive(done, today, 1, () => true);
  }

  if (freq.kind === 'weekdays') {
    return countConsecutive(done, today, 1, (d) => !isWeekend(d));
  }

  // weekly_n
  const n = freq.n;
  const currentWeekStart = startOfWeek(today, weekStart);
  const currentCount = countInRange(done, currentWeekStart, addDays(currentWeekStart, 6));
  let streak = currentCount >= n ? 1 : 0;

  let cursor = addDays(currentWeekStart, -7);
  while (true) {
    const count = countInRange(done, cursor, addDays(cursor, 6));
    if (count >= n) {
      streak += 1;
      cursor = addDays(cursor, -7);
    } else {
      break;
    }
  }
  return streak;
}

function countConsecutive(
  done: Set<string>,
  today: Date,
  graceForToday: 0 | 1,
  isQualifyingDay: (d: Date) => boolean,
): number {
  let streak = 0;
  let cursor = new Date(today);

  // Skip non-qualifying days at the start (e.g. weekends for 'weekdays').
  while (!isQualifyingDay(cursor)) cursor = addDays(cursor, -1);

  // Today: grace applies — if not done, don't break the streak but also don't count.
  if (done.has(dayKey(cursor))) {
    streak += 1;
  } else if (graceForToday === 0) {
    return 0;
  }
  cursor = addDays(cursor, -1);

  while (true) {
    while (!isQualifyingDay(cursor)) cursor = addDays(cursor, -1);
    if (done.has(dayKey(cursor))) {
      streak += 1;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }

  return streak;
}

function countInRange(done: Set<string>, start: Date, end: Date): number {
  let count = 0;
  const endKey = dayKey(end);
  let cursor = new Date(start);
  while (dayKey(cursor) <= endKey) {
    if (done.has(dayKey(cursor))) count += 1;
    cursor = addDays(cursor, 1);
  }
  return count;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- streak
```

Expected: all 11 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/domain/streak.ts src/domain/streak.test.ts
git commit -m "feat(domain): frequency-aware streak calculation"
```

---

## Task 7: Colors module

**Files:**
- Create: `src/domain/colors.ts`, `src/domain/colors.test.ts`

- [ ] **Step 1: Write the failing test `src/domain/colors.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { COLOR_KEYS, isColorKey } from './colors';

describe('COLOR_KEYS', () => {
  it('includes all six palette keys', () => {
    expect(COLOR_KEYS).toEqual(['green', 'amber', 'coral', 'blue', 'red', 'teal']);
  });
});

describe('isColorKey', () => {
  it('accepts known keys', () => {
    expect(isColorKey('green')).toBe(true);
    expect(isColorKey('coral')).toBe(true);
  });
  it('rejects unknown keys', () => {
    expect(isColorKey('purple')).toBe(false);
    expect(isColorKey('')).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- colors
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement `src/domain/colors.ts`**

```ts
export const COLOR_KEYS = ['green', 'amber', 'coral', 'blue', 'red', 'teal'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

export function isColorKey(value: string): value is ColorKey {
  return (COLOR_KEYS as readonly string[]).includes(value);
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- colors
```

Expected: all 3 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/domain/colors.ts src/domain/colors.test.ts
git commit -m "feat(domain): color-key constants and guard"
```

---

## Task 8: DB types and schema

**Files:**
- Create: `src/db/types.ts`, `src/db/schema.sql`

- [ ] **Step 1: Write `src/db/types.ts`**

```ts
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
```

- [ ] **Step 2: Write `src/db/schema.sql`** (source of truth for migrations)

```sql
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
);

CREATE TABLE IF NOT EXISTS completions (
  habit_id   TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  day        TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (habit_id, day)
);

CREATE INDEX IF NOT EXISTS idx_completions_day ON completions(day);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
```

- [ ] **Step 3: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exit code 0.

- [ ] **Step 4: Commit**

```bash
git add src/db/types.ts src/db/schema.sql
git commit -m "feat(db): types and schema"
```

---

## Task 9: DB worker + main-thread client

**Files:**
- Create: `src/db/worker.ts`, `src/db/client.ts`

The sqlite-wasm package ships a Worker1 Promiser that handles most of the message plumbing. We use OPFS-SAH-Pool VFS so the app works without cross-origin isolation.

- [ ] **Step 1: Write `src/db/worker.ts`**

```ts
// Worker entry. @sqlite.org/sqlite-wasm's sqlite3Worker1Promiser loads this
// indirectly via its default URL, but keeping an explicit entry here documents
// the contract and lets us customize init if needed.
import { sqlite3Worker1Promiser } from '@sqlite.org/sqlite-wasm';
export { sqlite3Worker1Promiser };
```

- [ ] **Step 2: Write `src/db/client.ts`**

```ts
import { sqlite3Worker1Promiser } from '@sqlite.org/sqlite-wasm';

type Promiser = ReturnType<typeof sqlite3Worker1Promiser>;

type Bind = null | string | number | boolean | Uint8Array;

let promiserPromise: Promise<Promiser> | null = null;
let dbId: string | null = null;

async function getPromiser(): Promise<Promiser> {
  if (promiserPromise) return promiserPromise;

  promiserPromise = new Promise((resolve) => {
    const p = sqlite3Worker1Promiser({
      onready: () => resolve(p),
    });
  });

  const p = await promiserPromise;

  // Open a persistent database using OPFS-SAH-Pool VFS (no COOP/COEP required).
  const openResp = await p('open', {
    filename: 'file:habitflow.sqlite3',
    vfs: 'opfs-sahpool',
  });
  dbId = openResp.dbId ?? null;

  return p;
}

async function call<T = unknown>(
  type: 'exec',
  args: {
    sql: string;
    bind?: Bind[];
    returnValue?: 'resultRows' | 'saveSql';
    rowMode?: 'object' | 'array';
  },
): Promise<T> {
  const p = await getPromiser();
  const resp = await p(type, { dbId: dbId ?? undefined, ...args });
  return resp.result as T;
}

export async function exec(sql: string, bind: Bind[] = []): Promise<void> {
  await call<void>('exec', { sql, bind });
}

export async function query<Row = Record<string, unknown>>(
  sql: string,
  bind: Bind[] = [],
): Promise<Row[]> {
  const result = await call<{ resultRows: Row[] }>('exec', {
    sql,
    bind,
    returnValue: 'resultRows',
    rowMode: 'object',
  });
  return (result?.resultRows ?? []) as Row[];
}

export async function tx(fn: () => Promise<void>): Promise<void> {
  await exec('BEGIN');
  try {
    await fn();
    await exec('COMMIT');
  } catch (err) {
    await exec('ROLLBACK');
    throw err;
  }
}

/** Force-open the connection. Call once during bootstrap. */
export async function openDatabase(): Promise<void> {
  await getPromiser();
}
```

- [ ] **Step 3: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exit code 0.

- [ ] **Step 4: Commit**

```bash
git add src/db/worker.ts src/db/client.ts
git commit -m "feat(db): sqlite-wasm worker + main-thread client"
```

---

## Task 10: Migrations runner

**Files:**
- Create: `src/db/migrations.ts`, `src/db/migrations.test.ts`

- [ ] **Step 1: Write the failing test `src/db/migrations.test.ts`**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- migrations
```

Expected: FAIL — `runMigrations` not exported.

- [ ] **Step 3: Implement `src/db/migrations.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- migrations
```

Expected: 2 tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/db/migrations.ts src/db/migrations.test.ts
git commit -m "feat(db): migration runner v1"
```

---

## Task 11: Typed queries (habits, completions, settings)

**Files:**
- Create: `src/db/queries.ts`, `src/db/queries.test.ts`

- [ ] **Step 1: Write the failing test `src/db/queries.test.ts`**

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npm test -- queries
```

Expected: FAIL — queries module not found.

- [ ] **Step 3: Implement `src/db/queries.ts`**

```ts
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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- queries
```

Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add src/db/queries.ts src/db/queries.test.ts
git commit -m "feat(db): typed queries for habits, completions, settings"
```

---

## Task 12: React hooks for DB access

**Files:**
- Create: `src/hooks/use-habits.ts`, `src/hooks/use-completions.ts`, `src/hooks/use-settings.ts`

- [ ] **Step 1: Write `src/hooks/use-habits.ts`**

```ts
import { useCallback, useEffect, useState } from 'react';
import type { Habit } from '../db/types';
import {
  listHabits,
  insertHabit,
  updateHabit,
  archiveHabit,
  deleteHabitHard,
} from '../db/queries';

export function useHabits() {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const next = await listHabits();
    setHabits(next);
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next = await listHabits();
      if (!cancelled) {
        setHabits(next);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const create = useCallback(
    async (habit: Habit) => {
      await insertHabit(habit);
      await refresh();
    },
    [refresh],
  );

  const update = useCallback(
    async (habit: Habit) => {
      await updateHabit(habit);
      await refresh();
    },
    [refresh],
  );

  const archive = useCallback(
    async (id: string) => {
      await archiveHabit(id);
      await refresh();
    },
    [refresh],
  );

  const removePermanent = useCallback(
    async (id: string) => {
      await deleteHabitHard(id);
      await refresh();
    },
    [refresh],
  );

  return { habits, loading, refresh, create, update, archive, removePermanent };
}
```

- [ ] **Step 2: Write `src/hooks/use-completions.ts`**

```ts
import { useCallback, useEffect, useState } from 'react';
import {
  listCompletionsForHabit,
  listCompletionsInRange,
  toggleCompletion,
} from '../db/queries';

export function useCompletionsForHabit(habitId: string | null) {
  const [completions, setCompletions] = useState<string[]>([]);

  const refresh = useCallback(async () => {
    if (!habitId) {
      setCompletions([]);
      return;
    }
    setCompletions(await listCompletionsForHabit(habitId));
  }, [habitId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const toggle = useCallback(
    async (day: string, force?: 'on' | 'off') => {
      if (!habitId) return;
      await toggleCompletion(habitId, day, force);
      await refresh();
    },
    [habitId, refresh],
  );

  return { completions, toggle, refresh };
}

export function useCompletionsInRange(startDay: string, endDay: string) {
  const [completions, setCompletions] = useState<{ habitId: string; day: string }[]>([]);

  const refresh = useCallback(async () => {
    setCompletions(await listCompletionsInRange(startDay, endDay));
  }, [startDay, endDay]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { completions, refresh };
}
```

- [ ] **Step 3: Write `src/hooks/use-settings.ts`**

```ts
import { useCallback, useEffect, useState } from 'react';
import { getSetting, setSetting } from '../db/queries';
import type { SettingsShape } from '../db/types';

const DEFAULTS: SettingsShape = {
  userName: null,
  onboardedAt: null,
  theme: 'system',
  weekStartsOn: 'mon',
  schemaVersion: 1,
};

export function useSettings() {
  const [settings, setSettings] = useState<SettingsShape>(DEFAULTS);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const [userName, onboardedAt, theme, weekStartsOn, schemaVersion] = await Promise.all([
      getSetting('user_name'),
      getSetting('onboarded_at'),
      getSetting('theme'),
      getSetting('week_starts_on'),
      getSetting('schema_version'),
    ]);
    setSettings({
      userName,
      onboardedAt,
      theme: (theme as SettingsShape['theme']) ?? 'system',
      weekStartsOn: (weekStartsOn as SettingsShape['weekStartsOn']) ?? 'mon',
      schemaVersion: schemaVersion ? Number(schemaVersion) : 1,
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const update = useCallback(
    async (patch: Partial<SettingsShape>) => {
      const writes: Promise<void>[] = [];
      if (patch.userName !== undefined) writes.push(setSetting('user_name', patch.userName ?? ''));
      if (patch.onboardedAt !== undefined)
        writes.push(setSetting('onboarded_at', patch.onboardedAt ?? ''));
      if (patch.theme !== undefined) writes.push(setSetting('theme', patch.theme));
      if (patch.weekStartsOn !== undefined)
        writes.push(setSetting('week_starts_on', patch.weekStartsOn));
      await Promise.all(writes);
      await refresh();
    },
    [refresh],
  );

  return { settings, loading, update, refresh };
}
```

- [ ] **Step 4: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exit code 0.

- [ ] **Step 5: Commit**

```bash
git add src/hooks/
git commit -m "feat(hooks): useHabits, useCompletions, useSettings"
```

---

## Task 13: BottomSheet, SegmentedControl, ConfirmDialog

**Files:**
- Create: `src/components/bottom-sheet/bottom-sheet.tsx`, `.module.css`, `.test.tsx`
- Create: `src/components/segmented-control/segmented-control.tsx`, `.module.css`
- Create: `src/components/confirm-dialog/confirm-dialog.tsx`, `.module.css`

- [ ] **Step 1: Write `src/components/bottom-sheet/bottom-sheet.module.css`**

```css
.scrim {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 50;
  animation: fade-in 160ms ease-out;
}

.sheet {
  position: fixed;
  left: 50%;
  bottom: 0;
  transform: translateX(-50%);
  width: 100%;
  max-width: 480px;
  background: var(--bg-card);
  border-radius: var(--radius-xl) var(--radius-xl) 0 0;
  box-shadow: var(--shadow-lg);
  z-index: 51;
  padding: 8px 20px 24px;
  padding-bottom: calc(24px + env(safe-area-inset-bottom));
  max-height: 90vh;
  overflow-y: auto;
  animation: slide-up 220ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.handle {
  width: 36px;
  height: 4px;
  border-radius: 2px;
  background: var(--gray-200);
  margin: 6px auto 12px;
}

.title {
  font-size: 16px;
  font-weight: 600;
  color: var(--gray-900);
  text-align: center;
  margin-bottom: 16px;
}

@keyframes fade-in {
  from { opacity: 0; }
  to   { opacity: 1; }
}

@keyframes slide-up {
  from { transform: translate(-50%, 100%); }
  to   { transform: translate(-50%, 0); }
}
```

- [ ] **Step 2: Write `src/components/bottom-sheet/bottom-sheet.tsx`**

```tsx
import { useEffect, type ReactNode } from 'react';
import styles from './bottom-sheet.module.css';

interface Props {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({ open, title, onClose, children }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <>
      <div className={styles.scrim} onClick={onClose} aria-hidden />
      <div className={styles.sheet} role="dialog" aria-modal="true" aria-label={title}>
        <div className={styles.handle} />
        {title && <div className={styles.title}>{title}</div>}
        {children}
      </div>
    </>
  );
}
```

- [ ] **Step 3: Write the failing test `src/components/bottom-sheet/bottom-sheet.test.tsx`**

```tsx
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BottomSheet } from './bottom-sheet';

describe('BottomSheet', () => {
  it('renders nothing when closed', () => {
    render(
      <BottomSheet open={false} onClose={() => {}}>
        <div>content</div>
      </BottomSheet>,
    );
    expect(screen.queryByText('content')).toBeNull();
  });

  it('renders children with a title when open', () => {
    render(
      <BottomSheet open title="New habit" onClose={() => {}}>
        <div>content</div>
      </BottomSheet>,
    );
    expect(screen.getByText('New habit')).toBeInTheDocument();
    expect(screen.getByText('content')).toBeInTheDocument();
  });

  it('calls onClose when Escape pressed', () => {
    const onClose = vi.fn();
    render(
      <BottomSheet open onClose={onClose}>
        <div>content</div>
      </BottomSheet>,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });
});
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npm test -- bottom-sheet
```

Expected: 3 tests pass.

- [ ] **Step 5: Write `src/components/segmented-control/segmented-control.module.css`**

```css
.wrap {
  display: inline-flex;
  background: var(--bg-subtle);
  border-radius: var(--radius-md);
  padding: 2px;
  width: 100%;
}

.btn {
  flex: 1;
  padding: 8px 12px;
  border: none;
  background: transparent;
  border-radius: calc(var(--radius-md) - 2px);
  font-size: 13px;
  font-weight: 500;
  color: var(--gray-600);
  transition: background .15s, color .15s;
}

.btn[aria-pressed="true"] {
  background: var(--bg-card);
  color: var(--gray-900);
  box-shadow: var(--shadow-sm);
}
```

- [ ] **Step 6: Write `src/components/segmented-control/segmented-control.tsx`**

```tsx
import styles from './segmented-control.module.css';

interface Props<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}

export function SegmentedControl<T extends string>({ value, onChange, options }: Props<T>) {
  return (
    <div className={styles.wrap} role="tablist">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="tab"
          aria-pressed={opt.value === value}
          className={styles.btn}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 7: Write `src/components/confirm-dialog/confirm-dialog.module.css`**

```css
.scrim {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.dialog {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  padding: 20px;
  max-width: 320px;
  width: 100%;
}

.title { font-size: 16px; font-weight: 600; color: var(--gray-900); margin-bottom: 6px; }
.body  { font-size: 13px; color: var(--gray-600); margin-bottom: 16px; }
.row   { display: flex; gap: 8px; justify-content: flex-end; }

.btn {
  padding: 8px 16px;
  border: none;
  border-radius: var(--radius-md);
  font-size: 14px;
  font-weight: 500;
}
.btn.cancel { background: var(--bg-subtle); color: var(--gray-800); }
.btn.danger { background: var(--red-400); color: #fff; }
.btn.primary { background: var(--green-400); color: #fff; }
```

- [ ] **Step 8: Write `src/components/confirm-dialog/confirm-dialog.tsx`**

```tsx
import styles from './confirm-dialog.module.css';

interface Props {
  open: boolean;
  title: string;
  body?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  tone = 'primary',
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null;
  return (
    <div className={styles.scrim} onClick={onCancel}>
      <div className={styles.dialog} role="alertdialog" onClick={(e) => e.stopPropagation()}>
        <div className={styles.title}>{title}</div>
        {body && <div className={styles.body}>{body}</div>}
        <div className={styles.row}>
          <button type="button" className={`${styles.btn} ${styles.cancel}`} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`${styles.btn} ${tone === 'danger' ? styles.danger : styles.primary}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 9: Verify typecheck and tests pass**

```bash
npm run typecheck && npm test
```

Expected: exit code 0, all tests green.

- [ ] **Step 10: Commit**

```bash
git add src/components/bottom-sheet/ src/components/segmented-control/ src/components/confirm-dialog/
git commit -m "feat(components): BottomSheet, SegmentedControl, ConfirmDialog"
```

---

## Task 14: NavBar + routing shell

**Files:**
- Create: `src/components/nav-bar/nav-bar.tsx`, `.module.css`
- Modify: `src/app.tsx`
- Modify: `src/main.tsx` (add DB bootstrap)

- [ ] **Step 1: Write `src/components/nav-bar/nav-bar.module.css`**

```css
.bar {
  display: flex;
  justify-content: space-around;
  padding: 12px 20px;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  border-top: 0.5px solid var(--border-subtle);
  background: var(--bg-card);
}

.item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  background: none;
  border: none;
  padding: 0;
  color: var(--gray-400);
}

.icon { font-size: 20px; line-height: 1; }
.label { font-size: 10px; }
.dot { width: 4px; height: 4px; border-radius: 50%; background: transparent; }

.item[data-active="true"] .label { color: var(--green-600); font-weight: 500; }
.item[data-active="true"] .dot   { background: var(--green-400); }
```

- [ ] **Step 2: Write `src/components/nav-bar/nav-bar.tsx`**

```tsx
import { NavLink } from 'react-router-dom';
import { Calendar, BarChart3, History, User } from 'lucide-react';
import styles from './nav-bar.module.css';

const tabs = [
  { to: '/today', label: 'Today', Icon: Calendar },
  { to: '/stats', label: 'Stats', Icon: BarChart3 },
  { to: '/history', label: 'History', Icon: History },
  { to: '/profile', label: 'Profile', Icon: User },
];

export function NavBar() {
  return (
    <nav className={styles.bar}>
      {tabs.map(({ to, label, Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={styles.item}
          data-active={undefined}
          aria-label={label}
        >
          {({ isActive }) => (
            <span className={styles.item} data-active={isActive}>
              <span className={styles.icon}>
                <Icon size={20} strokeWidth={isActive ? 2 : 1.5} />
              </span>
              <span className={styles.label}>{label}</span>
              <span className={styles.dot} />
            </span>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
```

- [ ] **Step 3: Rewrite `src/app.tsx` with the router shell**

```tsx
import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavBar } from './components/nav-bar/nav-bar';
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

  if (!ready) {
    return <div className="app-shell" style={{ padding: 24 }}>Loading…</div>;
  }

  return (
    <BrowserRouter>
      <div className="app-shell">
        <main style={{ flex: 1, overflowY: 'auto' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/today" replace />} />
            <Route path="/today" element={<Placeholder name="Today" />} />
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
```

- [ ] **Step 4: Run dev server and click through the tabs**

```bash
npm run dev
```

Expected: placeholder for each tab renders; active tab indicator shifts.

- [ ] **Step 5: Commit**

```bash
git add src/components/nav-bar/ src/app.tsx
git commit -m "feat(shell): NavBar + router + DB bootstrap"
```

---

## Task 15: WeekStrip component

**Files:**
- Create: `src/components/week-strip/week-strip.tsx`, `.module.css`

- [ ] **Step 1: Write `src/components/week-strip/week-strip.module.css`**

```css
.strip { display: flex; gap: 4px; padding: 12px 20px 8px; }
.chip { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; background: none; border: none; padding: 0; }
.label { font-size: 10px; color: var(--gray-400); }
.dot { width: 28px; height: 28px; border-radius: 50%; border: 0.5px solid var(--border-subtle); display: flex; align-items: center; justify-content: center; font-size: 11px; font-weight: 500; color: var(--gray-400); }
.chip[data-state="past"] .dot { background: var(--bg-subtle); }
.chip[data-state="today"] .dot { border: 1.5px solid var(--green-400); color: var(--green-400); }
.chip[data-state="future"] .dot { opacity: 0.4; }
.chip[data-focal="true"] .dot { box-shadow: 0 0 0 2px var(--green-400); }
```

- [ ] **Step 2: Write `src/components/week-strip/week-strip.tsx`**

```tsx
import { addDays, dayKey, startOfWeek, type WeekStart } from '../../domain/dates';
import styles from './week-strip.module.css';

interface Props {
  today: Date;
  focalDay: string;
  weekStart: WeekStart;
  onSelect: (day: string) => void;
}

export function WeekStrip({ today, focalDay, weekStart, onSelect }: Props) {
  const start = startOfWeek(today, weekStart);
  const todayKey = dayKey(today);
  const labels = weekStart === 'mon'
    ? ['M', 'T', 'W', 'T', 'F', 'S', 'S']
    : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  return (
    <div className={styles.strip}>
      {labels.map((label, i) => {
        const date = addDays(start, i);
        const key = dayKey(date);
        const state = key < todayKey ? 'past' : key === todayKey ? 'today' : 'future';
        const interactive = state !== 'future';
        return (
          <button
            key={key}
            type="button"
            className={styles.chip}
            data-state={state}
            data-focal={key === focalDay}
            disabled={!interactive}
            onClick={() => interactive && onSelect(key)}
          >
            <span className={styles.label}>{label}</span>
            <span className={styles.dot}>{date.getDate()}</span>
          </button>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 3: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exit code 0.

- [ ] **Step 4: Commit**

```bash
git add src/components/week-strip/
git commit -m "feat(components): WeekStrip"
```

---

## Task 16: HabitCard component

**Files:**
- Create: `src/components/habit-card/habit-card.tsx`, `.module.css`

- [ ] **Step 1: Write `src/components/habit-card/habit-card.module.css`**

```css
.card {
  border-radius: var(--radius-lg);
  border: 0.5px solid var(--border-subtle);
  overflow: hidden;
  background: var(--bg-card);
}

.header { display: flex; align-items: center; padding: 14px 16px 10px; gap: 10px; }

.icon {
  width: 36px; height: 36px;
  border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; flex-shrink: 0;
  background: var(--habit-tint);
}

.meta { flex: 1; min-width: 0; }
.name { font-size: 14px; font-weight: 500; color: var(--gray-900); }
.sub  { font-size: 11px; color: var(--gray-400); margin-top: 1px; }

.toggle {
  width: 44px; height: 26px;
  border-radius: 13px;
  border: 0.5px solid var(--gray-200);
  background: var(--bg-subtle);
  position: relative; transition: background .2s;
  flex-shrink: 0;
}
.toggle[data-on="true"] { background: var(--habit-color); border-color: var(--habit-color); }
.knob {
  width: 20px; height: 20px; border-radius: 50%;
  background: #fff; position: absolute; top: 2px; left: 2px;
  transition: left .2s;
}
.toggle[data-on="true"] .knob { left: 20px; }

.week { display: flex; gap: 5px; padding: 0 16px 14px; }
.cell {
  flex: 1; height: 6px; border-radius: 3px;
  background: var(--bg-app);
}
.cell[data-state="done"] { background: var(--habit-color); }
.cell[data-state="bonus"] { background: var(--habit-color); opacity: 0.7; }
.cell[data-state="optional"] { background: var(--bg-app); opacity: 0.5; }
.cell[data-today="true"] { outline: 1.5px solid var(--gray-200); outline-offset: 1px; }

.stats { display: flex; gap: 8px; padding: 0 16px 14px; }
.stat { flex: 1; background: var(--bg-subtle); border-radius: var(--radius-md); padding: 10px 10px 8px; }
.val { font-size: 18px; font-weight: 500; color: var(--habit-strong); }
.lbl { font-size: 10px; color: var(--gray-400); margin-top: 2px; }
```

- [ ] **Step 2: Write `src/components/habit-card/habit-card.tsx`**

```tsx
import { addDays, dayKey, isWeekend, startOfWeek, type WeekStart } from '../../domain/dates';
import { isRequiredDay } from '../../domain/frequency';
import { calculateStreak } from '../../domain/streak';
import type { Habit } from '../../db/types';
import styles from './habit-card.module.css';

interface Props {
  habit: Habit;
  today: Date;
  focalDay: string;
  completions: string[];
  weekStart: WeekStart;
  onToggle: () => void;
  onEdit: () => void;
}

export function HabitCard({
  habit,
  today,
  focalDay,
  completions,
  weekStart,
  onToggle,
  onEdit,
}: Props) {
  const done = new Set(completions);
  const isOn = done.has(focalDay);

  const weekStartDate = startOfWeek(today, weekStart);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStartDate, i));
  const thisWeekCount = weekDays.filter((d) => done.has(dayKey(d))).length;

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const thisMonthCount = completions.filter(
    (day) => day >= dayKey(monthStart) && day <= dayKey(monthEnd),
  ).length;

  const streak = calculateStreak(habit.frequency, completions, today, weekStart);

  const subtitle = buildSubtitle(habit, isOn, focalDay, thisWeekCount);

  const todayKey = dayKey(today);

  return (
    <div className={styles.card} data-color={habit.colorKey}>
      <div className={styles.header}>
        <button
          type="button"
          className={styles.icon}
          onClick={onEdit}
          aria-label={`Edit ${habit.name}`}
        >
          {habit.icon}
        </button>
        <div className={styles.meta}>
          <div className={styles.name}>{habit.name}</div>
          <div className={styles.sub}>{subtitle}</div>
        </div>
        <button
          type="button"
          className={styles.toggle}
          data-on={isOn}
          onClick={onToggle}
          aria-label={isOn ? `Unmark ${habit.name}` : `Mark ${habit.name} done`}
        >
          <span className={styles.knob} />
        </button>
      </div>

      <div className={styles.week}>
        {weekDays.map((d, i) => {
          const key = dayKey(d);
          const isToday = key === todayKey;
          const state = cellState(habit, d, i, done, thisWeekCount);
          return <div key={key} className={styles.cell} data-state={state} data-today={isToday} />;
        })}
      </div>

      <div className={styles.stats}>
        <div className={styles.stat}>
          <div className={styles.val}>{thisWeekCount}</div>
          <div className={styles.lbl}>this week</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.val}>{thisMonthCount}</div>
          <div className={styles.lbl}>this month</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.val}>{streak}</div>
          <div className={styles.lbl}>day streak</div>
        </div>
      </div>
    </div>
  );
}

function buildSubtitle(habit: Habit, isOn: boolean, focalDay: string, weekCount: number): string {
  if (habit.frequency.kind === 'weekly_n') {
    return `${weekCount} of ${habit.frequency.n} this week`;
  }
  if (focalDay === todayKeyFast()) {
    return isOn ? 'Completed today' : 'Not marked today';
  }
  return isOn ? `Completed ${focalDay}` : `Not marked ${focalDay}`;
}

function todayKeyFast(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function cellState(
  habit: Habit,
  date: Date,
  indexInWeek: number,
  done: Set<string>,
  weekCount: number,
): 'done' | 'bonus' | 'optional' | 'idle' {
  if (habit.frequency.kind === 'weekly_n') {
    return indexInWeek < weekCount ? 'done' : 'idle';
  }
  if (done.has(dayKey(date))) {
    if (habit.frequency.kind === 'weekdays' && isWeekend(date)) return 'bonus';
    return 'done';
  }
  if (!isRequiredDay(habit.frequency, date)) return 'optional';
  return 'idle';
}
```

- [ ] **Step 3: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exit code 0.

- [ ] **Step 4: Commit**

```bash
git add src/components/habit-card/
git commit -m "feat(components): HabitCard"
```

---

## Task 17: Today screen (without add/edit sheet)

**Files:**
- Create: `src/screens/today/today.tsx`, `.module.css`
- Modify: `src/app.tsx` (use real Today screen)

- [ ] **Step 1: Write `src/screens/today/today.module.css`**

```css
.screen { display: flex; flex-direction: column; }

.header {
  padding: 14px 20px 12px;
  border-bottom: 0.5px solid var(--border-subtle);
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.greet { font-size: 13px; color: var(--gray-400); }
.title { font-size: 20px; font-weight: 500; color: var(--gray-900); margin-top: 2px; }
.avatar {
  width: 34px; height: 34px; border-radius: 50%;
  background: var(--green-100); color: var(--green-600);
  display: flex; align-items: center; justify-content: center;
  font-size: 13px; font-weight: 500;
}

.list { padding: 8px 16px 20px; display: flex; flex-direction: column; gap: 12px; }

.sectionLabel {
  font-size: 11px; font-weight: 500; color: var(--gray-400);
  padding: 2px 0 6px; letter-spacing: .04em;
}

.addBtn {
  width: 100%;
  padding: 12px;
  border: 0.5px dashed var(--gray-200);
  border-radius: var(--radius-lg);
  background: transparent;
  color: var(--gray-400);
  font-size: 13px;
}
.addBtn:hover { background: var(--bg-subtle); }

.empty { text-align: center; padding: 32px 16px; }
.emptyTitle { font-size: 16px; font-weight: 500; color: var(--gray-900); margin-bottom: 6px; }
.emptyBody  { font-size: 13px; color: var(--gray-400); margin-bottom: 16px; }
```

- [ ] **Step 2: Write `src/screens/today/today.tsx`**

```tsx
import { useMemo, useState } from 'react';
import { WeekStrip } from '../../components/week-strip/week-strip';
import { HabitCard } from '../../components/habit-card/habit-card';
import { useHabits } from '../../hooks/use-habits';
import { useSettings } from '../../hooks/use-settings';
import { useCompletionsInRange } from '../../hooks/use-completions';
import { addDays, dayKey, startOfWeek } from '../../domain/dates';
import { toggleCompletion } from '../../db/queries';
import styles from './today.module.css';

const WEEK_DAY_LONG = [
  'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface TodayProps {
  onAddHabit: () => void;
  onEditHabit: (habitId: string) => void;
}

export function TodayScreen({ onAddHabit, onEditHabit }: TodayProps) {
  const today = useMemo(() => new Date(), []);
  const { habits, refresh } = useHabits();
  const { settings } = useSettings();
  const [focalDay, setFocalDay] = useState(() => dayKey(today));

  const start = startOfWeek(today, settings.weekStartsOn);
  const end = addDays(start, 6);
  const { completions, refresh: refreshCompletions } = useCompletionsInRange(
    dayKey(start),
    dayKey(end),
  );

  const initials = settings.userName?.trim().slice(0, 2).toUpperCase() || '·';

  async function handleToggle(habitId: string) {
    await toggleCompletion(habitId, focalDay);
    await refreshCompletions();
    await refresh();
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <div>
          <div className={styles.greet}>
            {WEEK_DAY_LONG[today.getDay()]}, {today.getDate()} {MONTH_SHORT[today.getMonth()]}
          </div>
          <div className={styles.title}>My Habits</div>
        </div>
        <div className={styles.avatar} aria-label={settings.userName ?? 'Anonymous'}>{initials}</div>
      </div>

      <WeekStrip today={today} focalDay={focalDay} weekStart={settings.weekStartsOn} onSelect={setFocalDay} />

      <div className={styles.list}>
        <div className={styles.sectionLabel}>TODAY</div>

        {habits.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyTitle}>No habits yet.</div>
            <div className={styles.emptyBody}>Start tracking what matters.</div>
            <button type="button" className={styles.addBtn} onClick={onAddHabit}>+ Add new habit</button>
          </div>
        ) : (
          <>
            {habits.map((h) => (
              <HabitCard
                key={h.id}
                habit={h}
                today={today}
                focalDay={focalDay}
                weekStart={settings.weekStartsOn}
                completions={completions
                  .filter((c) => c.habitId === h.id)
                  .map((c) => c.day)}
                onToggle={() => handleToggle(h.id)}
                onEdit={() => onEditHabit(h.id)}
              />
            ))}
            <button type="button" className={styles.addBtn} onClick={onAddHabit}>+ Add new habit</button>
          </>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Update `src/app.tsx` to use the real Today screen with stub callbacks**

```tsx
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
```

- [ ] **Step 4: Run dev server and sanity-check**

```bash
npm run dev
```

Expected: empty state renders with "+ Add new habit" button; clicking it alerts.

- [ ] **Step 5: Commit**

```bash
git add src/screens/today/ src/app.tsx
git commit -m "feat(screens): Today screen with week strip + habit cards"
```

---

## Task 18: EmojiPicker, ColorPicker, FrequencyPicker

**Files:**
- Create: `src/components/emoji-picker/emoji-picker.tsx`, `.module.css`
- Create: `src/components/color-picker/color-picker.tsx`, `.module.css`
- Create: `src/components/frequency-picker/frequency-picker.tsx`, `.module.css`

- [ ] **Step 1: Write `src/components/emoji-picker/emoji-picker.module.css`**

```css
.row { display: flex; gap: 6px; overflow-x: auto; padding: 4px 0 8px; scroll-snap-type: x mandatory; }
.item {
  flex-shrink: 0;
  width: 40px; height: 40px;
  border-radius: var(--radius-md);
  border: 0.5px solid var(--border-subtle);
  background: var(--bg-card);
  display: flex; align-items: center; justify-content: center;
  font-size: 20px;
  scroll-snap-align: start;
}
.item[aria-pressed="true"] {
  border: 1.5px solid var(--green-400);
  background: var(--green-50);
}
```

- [ ] **Step 2: Write `src/components/emoji-picker/emoji-picker.tsx`**

```tsx
import styles from './emoji-picker.module.css';

const EMOJIS = [
  '💪', '🏃', '🧘', '🚴', '🏊', '⚽', '🥗', '🍔', '💧', '☕',
  '📚', '✍️', '🧠', '🎧', '🎸', '🎨', '🧹', '🛏️', '🪥', '🧴',
  '💼', '💻', '📞', '🌱', '🌳', '🐕', '🚭', '🍷', '💊', '😴',
];

interface Props {
  value: string;
  onChange: (emoji: string) => void;
}

export function EmojiPicker({ value, onChange }: Props) {
  return (
    <div className={styles.row} role="radiogroup" aria-label="Icon">
      {EMOJIS.map((e) => (
        <button
          key={e}
          type="button"
          className={styles.item}
          aria-pressed={value === e}
          onClick={() => onChange(e)}
        >
          {e}
        </button>
      ))}
    </div>
  );
}
```

- [ ] **Step 3: Write `src/components/color-picker/color-picker.module.css`**

```css
.row { display: flex; gap: 10px; padding: 4px 0 8px; }
.swatch {
  width: 36px; height: 36px; border-radius: 50%;
  border: 2px solid transparent;
  background: var(--habit-color);
}
.swatch[aria-pressed="true"] {
  border-color: var(--gray-900);
  box-shadow: 0 0 0 2px var(--bg-card) inset;
}
```

- [ ] **Step 4: Write `src/components/color-picker/color-picker.tsx`**

```tsx
import { COLOR_KEYS, type ColorKey } from '../../domain/colors';
import styles from './color-picker.module.css';

interface Props {
  value: ColorKey;
  onChange: (value: ColorKey) => void;
}

export function ColorPicker({ value, onChange }: Props) {
  return (
    <div className={styles.row} role="radiogroup" aria-label="Color">
      {COLOR_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          className={styles.swatch}
          data-color={key}
          aria-pressed={value === key}
          aria-label={key}
          onClick={() => onChange(key)}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 5: Write `src/components/frequency-picker/frequency-picker.module.css`**

```css
.wrap { display: flex; flex-direction: column; gap: 10px; }
.stepper { display: flex; align-items: center; gap: 12px; }
.stepperBtn {
  width: 32px; height: 32px;
  border-radius: var(--radius-md);
  border: 0.5px solid var(--border-subtle);
  background: var(--bg-card);
  font-size: 18px;
}
.stepperVal { font-size: 14px; font-weight: 500; min-width: 60px; text-align: center; }
```

- [ ] **Step 6: Write `src/components/frequency-picker/frequency-picker.tsx`**

```tsx
import { SegmentedControl } from '../segmented-control/segmented-control';
import type { HabitFrequency } from '../../domain/frequency';
import styles from './frequency-picker.module.css';

type Kind = 'daily' | 'weekdays' | 'weekly_n';

interface Props {
  value: HabitFrequency;
  onChange: (freq: HabitFrequency) => void;
}

export function FrequencyPicker({ value, onChange }: Props) {
  const kind: Kind = value.kind;

  function selectKind(k: Kind) {
    if (k === 'daily') onChange({ kind: 'daily' });
    else if (k === 'weekdays') onChange({ kind: 'weekdays' });
    else onChange({ kind: 'weekly_n', n: value.kind === 'weekly_n' ? value.n : 3 });
  }

  function setN(n: number) {
    const clamped = Math.max(1, Math.min(7, n));
    onChange({ kind: 'weekly_n', n: clamped });
  }

  return (
    <div className={styles.wrap}>
      <SegmentedControl<Kind>
        value={kind}
        onChange={selectKind}
        options={[
          { value: 'daily', label: 'Every day' },
          { value: 'weekdays', label: 'Weekdays' },
          { value: 'weekly_n', label: '× per week' },
        ]}
      />
      {value.kind === 'weekly_n' && (
        <div className={styles.stepper}>
          <button type="button" className={styles.stepperBtn} onClick={() => setN(value.n - 1)} aria-label="Decrease">−</button>
          <div className={styles.stepperVal}>{value.n}× per week</div>
          <button type="button" className={styles.stepperBtn} onClick={() => setN(value.n + 1)} aria-label="Increase">+</button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 7: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exit code 0.

- [ ] **Step 8: Commit**

```bash
git add src/components/emoji-picker/ src/components/color-picker/ src/components/frequency-picker/
git commit -m "feat(components): emoji, color, frequency pickers"
```

---

## Task 19: HabitFormSheet (add/edit) + wire into Today

**Files:**
- Create: `src/components/habit-form-sheet/habit-form-sheet.tsx`, `.module.css`
- Modify: `src/app.tsx`, `src/screens/today/today.tsx`

- [ ] **Step 1: Write `src/components/habit-form-sheet/habit-form-sheet.module.css`**

```css
.field { display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px; }
.label { font-size: 13px; font-weight: 500; color: var(--gray-800); }
.input {
  border: 0.5px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  font-size: 15px;
  color: var(--gray-900);
  background: var(--bg-card);
}
.input:focus { outline: none; border-color: var(--green-400); }

.actions { display: flex; gap: 8px; margin-top: 20px; }
.btn {
  flex: 1;
  padding: 12px 16px;
  border-radius: var(--radius-md);
  font-size: 15px;
  font-weight: 500;
  border: none;
}
.btn.primary { background: var(--green-400); color: #fff; }
.btn.ghost   { background: var(--bg-subtle); color: var(--gray-800); }

.deleteLink {
  display: block;
  margin-top: 16px;
  text-align: center;
  background: none;
  border: none;
  color: var(--red-400);
  font-size: 13px;
  padding: 8px;
}
```

- [ ] **Step 2: Write `src/components/habit-form-sheet/habit-form-sheet.tsx`**

```tsx
import { useEffect, useState } from 'react';
import { BottomSheet } from '../bottom-sheet/bottom-sheet';
import { EmojiPicker } from '../emoji-picker/emoji-picker';
import { ColorPicker } from '../color-picker/color-picker';
import { FrequencyPicker } from '../frequency-picker/frequency-picker';
import { ConfirmDialog } from '../confirm-dialog/confirm-dialog';
import type { Habit } from '../../db/types';
import type { HabitFrequency } from '../../domain/frequency';
import type { ColorKey } from '../../domain/colors';
import styles from './habit-form-sheet.module.css';

export interface HabitDraft {
  name: string;
  icon: string;
  colorKey: ColorKey;
  frequency: HabitFrequency;
}

interface Props {
  open: boolean;
  mode: 'create' | 'edit';
  initial?: Habit;
  onClose: () => void;
  onSave: (draft: HabitDraft) => Promise<void> | void;
  onArchive?: () => Promise<void> | void;
  onDeleteHard?: () => Promise<void> | void;
}

export function HabitFormSheet({ open, mode, initial, onClose, onSave, onArchive, onDeleteHard }: Props) {
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('💪');
  const [color, setColor] = useState<ColorKey>('green');
  const [freq, setFreq] = useState<HabitFrequency>({ kind: 'daily' });
  const [confirmDelete, setConfirmDelete] = useState<null | 'archive' | 'hard'>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setIcon(initial.icon);
      setColor(initial.colorKey);
      setFreq(initial.frequency);
    } else {
      setName('');
      setIcon('💪');
      setColor('green');
      setFreq({ kind: 'daily' });
    }
  }, [open, initial]);

  const canSave = name.trim().length > 0 && name.trim().length <= 40;

  async function save() {
    if (!canSave) return;
    await onSave({ name: name.trim(), icon, colorKey: color, frequency: freq });
    onClose();
  }

  return (
    <>
      <BottomSheet open={open} onClose={onClose} title={mode === 'create' ? 'New habit' : 'Edit habit'}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="habit-name">Name</label>
          <input
            id="habit-name"
            className={styles.input}
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Gym"
          />
        </div>

        <div className={styles.field}>
          <div className={styles.label}>Icon</div>
          <EmojiPicker value={icon} onChange={setIcon} />
        </div>

        <div className={styles.field}>
          <div className={styles.label}>Color</div>
          <ColorPicker value={color} onChange={setColor} />
        </div>

        <div className={styles.field}>
          <div className={styles.label}>Frequency</div>
          <FrequencyPicker value={freq} onChange={setFreq} />
        </div>

        <div className={styles.actions}>
          <button type="button" className={`${styles.btn} ${styles.ghost}`} onClick={onClose}>Cancel</button>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={save} disabled={!canSave}>
            Save
          </button>
        </div>

        {mode === 'edit' && onArchive && (
          <button type="button" className={styles.deleteLink} onClick={() => setConfirmDelete('archive')}>
            Delete habit
          </button>
        )}
      </BottomSheet>

      <ConfirmDialog
        open={confirmDelete === 'archive'}
        title="Delete habit?"
        body="This hides the habit but keeps its history. You can reopen the sheet to delete permanently."
        tone="danger"
        confirmLabel="Archive"
        onConfirm={async () => {
          if (onArchive) await onArchive();
          setConfirmDelete(null);
          onClose();
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </>
  );
}
```

- [ ] **Step 3: Update `src/screens/today/today.tsx` to own an optional `editingHabitId` — no changes needed since callbacks come from parent. Instead, update `src/app.tsx` to own sheet state.**

Rewrite `src/app.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { NavBar } from './components/nav-bar/nav-bar';
import { TodayScreen } from './screens/today/today';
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
            <Route path="/stats" element={<Placeholder name="Stats" />} />
            <Route path="/history" element={<Placeholder name="History" />} />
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
```

- [ ] **Step 4: Run dev server and create a habit end-to-end**

```bash
npm run dev
```

Expected: "+ Add new habit" opens the sheet; saving creates a habit, card appears, toggle flips, stats update.

- [ ] **Step 5: Commit**

```bash
git add src/components/habit-form-sheet/ src/app.tsx
git commit -m "feat(habit-form): add/edit habit bottom sheet"
```

---

## Task 20: MonthCalendar component + DayDetailSheet

**Files:**
- Create: `src/components/month-calendar/month-calendar.tsx`, `.module.css`
- Create: `src/components/day-detail-sheet/day-detail-sheet.tsx`, `.module.css`

- [ ] **Step 1: Write `src/components/month-calendar/month-calendar.module.css`**

```css
.wrap { padding: 10px 16px 16px; }
.dowRow { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; margin-bottom: 4px; }
.dow { text-align: center; font-size: 10px; color: var(--gray-400); padding: 4px 0; }
.grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 3px; }

.cell {
  aspect-ratio: 1;
  border-radius: var(--radius-md);
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 2px;
  border: 0.5px solid transparent;
  background: transparent;
  padding: 0;
}
.cell[data-empty="true"] { pointer-events: none; }
.cell[data-today="true"] { border: 1.5px solid var(--green-400); }
.cell[data-future="true"] { opacity: 0.35; pointer-events: none; }
.cell:hover:not([data-empty="true"]):not([data-future="true"]) { background: var(--bg-subtle); }

.num { font-size: 11px; font-weight: 500; color: var(--gray-900); line-height: 1; }
.num[data-today="true"] { color: var(--green-600); }

.dots { display: flex; gap: 2px; }
.dot { width: 5px; height: 5px; border-radius: 50%; background: var(--habit-color); }
```

- [ ] **Step 2: Write `src/components/month-calendar/month-calendar.tsx`**

```tsx
import { dayKey } from '../../domain/dates';
import type { Habit } from '../../db/types';
import styles from './month-calendar.module.css';

interface Props {
  year: number;
  monthIndex: number; // 0..11
  today: Date;
  habits: Habit[];
  completionsByDay: Record<string, string[]>; // dayKey -> habitIds
  weekStartsOn: 'mon' | 'sun';
  onDayClick: (day: string) => void;
}

export function MonthCalendar({ year, monthIndex, today, habits, completionsByDay, weekStartsOn, onDayClick }: Props) {
  const dows = weekStartsOn === 'mon'
    ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
    : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstOfMonth = new Date(year, monthIndex, 1);
  const rawFirstDow = firstOfMonth.getDay(); // 0..6 (Sun..Sat)
  const offset = weekStartsOn === 'mon' ? (rawFirstDow === 0 ? 6 : rawFirstDow - 1) : rawFirstDow;

  const todayKey = dayKey(today);
  const habitsById = new Map(habits.map((h) => [h.id, h]));

  const cells: Array<{ key: string; day?: number; dayKeyStr?: string }> = [];
  for (let i = 0; i < offset; i++) cells.push({ key: `pad-${i}` });
  for (let d = 1; d <= daysInMonth; d++) {
    const dk = dayKey(new Date(year, monthIndex, d));
    cells.push({ key: dk, day: d, dayKeyStr: dk });
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.dowRow}>
        {dows.map((d) => (
          <div key={d} className={styles.dow}>{d}</div>
        ))}
      </div>
      <div className={styles.grid}>
        {cells.map((c) => {
          if (!c.day) {
            return <div key={c.key} className={styles.cell} data-empty="true" />;
          }
          const key = c.dayKeyStr!;
          const isToday = key === todayKey;
          const future = key > todayKey;
          const habitIds = completionsByDay[key] ?? [];
          return (
            <button
              key={key}
              type="button"
              className={styles.cell}
              data-today={isToday}
              data-future={future}
              onClick={() => !future && onDayClick(key)}
            >
              <span className={styles.num} data-today={isToday}>{c.day}</span>
              <div className={styles.dots}>
                {!future &&
                  habitIds.map((id) => {
                    const habit = habitsById.get(id);
                    if (!habit) return null;
                    return <span key={id} className={styles.dot} data-color={habit.colorKey} />;
                  })}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Write `src/components/day-detail-sheet/day-detail-sheet.module.css`**

```css
.list { display: flex; flex-direction: column; gap: 8px; }
.row {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 12px;
  background: var(--bg-subtle);
  border-radius: var(--radius-md);
}
.icon {
  width: 32px; height: 32px;
  border-radius: var(--radius-md);
  display: flex; align-items: center; justify-content: center;
  font-size: 16px;
  background: var(--habit-tint);
}
.name { flex: 1; font-size: 14px; color: var(--gray-900); }
.toggle {
  width: 40px; height: 24px;
  border-radius: 12px; border: 0.5px solid var(--gray-200);
  background: var(--bg-card); position: relative;
}
.toggle[data-on="true"] { background: var(--habit-color); border-color: var(--habit-color); }
.knob { width: 18px; height: 18px; border-radius: 50%; background: #fff; position: absolute; top: 2px; left: 2px; transition: left .15s; }
.toggle[data-on="true"] .knob { left: 18px; }
```

- [ ] **Step 4: Write `src/components/day-detail-sheet/day-detail-sheet.tsx`**

```tsx
import { BottomSheet } from '../bottom-sheet/bottom-sheet';
import type { Habit } from '../../db/types';
import styles from './day-detail-sheet.module.css';

interface Props {
  open: boolean;
  day: string | null;
  habits: Habit[];
  doneHabitIds: Set<string>;
  onToggle: (habitId: string) => void;
  onClose: () => void;
}

export function DayDetailSheet({ open, day, habits, doneHabitIds, onToggle, onClose }: Props) {
  return (
    <BottomSheet open={open && day !== null} title={day ?? ''} onClose={onClose}>
      <div className={styles.list}>
        {habits.map((h) => {
          const on = doneHabitIds.has(h.id);
          return (
            <div key={h.id} className={styles.row} data-color={h.colorKey}>
              <div className={styles.icon}>{h.icon}</div>
              <div className={styles.name}>{h.name}</div>
              <button
                type="button"
                className={styles.toggle}
                data-on={on}
                onClick={() => onToggle(h.id)}
                aria-label={on ? `Unmark ${h.name}` : `Mark ${h.name}`}
              >
                <span className={styles.knob} />
              </button>
            </div>
          );
        })}
      </div>
    </BottomSheet>
  );
}
```

- [ ] **Step 5: Verify typecheck passes**

```bash
npm run typecheck
```

Expected: exit code 0.

- [ ] **Step 6: Commit**

```bash
git add src/components/month-calendar/ src/components/day-detail-sheet/
git commit -m "feat(components): MonthCalendar + DayDetailSheet"
```

---

## Task 21: Stats screen

**Files:**
- Create: `src/screens/stats/stats.tsx`, `.module.css`
- Modify: `src/app.tsx` (wire the Stats route)

- [ ] **Step 1: Write `src/screens/stats/stats.module.css`**

```css
.screen { display: flex; flex-direction: column; }

.header {
  padding: 14px 20px 12px;
  border-bottom: 0.5px solid var(--border-subtle);
}
.topRow { display: flex; align-items: center; justify-content: space-between; }
.monthNav { display: flex; align-items: center; gap: 10px; }
.arrow {
  font-size: 18px; color: var(--gray-400);
  background: none; border: none; padding: 4px 8px;
}
.monthTitle { font-size: 17px; font-weight: 500; color: var(--gray-900); }

.legend { display: flex; gap: 12px; margin-top: 10px; flex-wrap: wrap; }
.legendItem { display: flex; align-items: center; gap: 5px; font-size: 11px; color: var(--gray-400); }
.legendDot { width: 8px; height: 8px; border-radius: 50%; background: var(--habit-color); }

.streakRow { display: flex; gap: 8px; padding: 0 16px 12px; flex-wrap: wrap; }
.streakPill {
  flex: 1 1 140px;
  border: 0.5px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: 8px 10px;
  display: flex; align-items: center; gap: 8px;
  background: var(--bg-card);
}
.streakIcon { font-size: 16px; }
.streakNum { font-size: 14px; font-weight: 500; color: var(--habit-strong); }
.streakDesc { font-size: 10px; color: var(--gray-400); }

.summary { display: flex; gap: 8px; padding: 0 16px 16px; flex-wrap: wrap; }
.sumCard {
  flex: 1 1 140px;
  background: var(--bg-subtle);
  border-radius: var(--radius-lg);
  padding: 10px 12px;
}
.sumIcon { font-size: 16px; margin-bottom: 4px; }
.sumVal  { font-size: 20px; font-weight: 500; color: var(--habit-strong); }
.sumLbl  { font-size: 10px; color: var(--gray-400); margin-top: 1px; }
.sumBarWrap { margin-top: 8px; height: 4px; background: var(--border-subtle); border-radius: 2px; overflow: hidden; }
.sumBar { height: 100%; background: var(--habit-color); border-radius: 2px; }
```

- [ ] **Step 2: Write `src/screens/stats/stats.tsx`**

```tsx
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
```

- [ ] **Step 3: Wire Stats route in `src/app.tsx`**

Replace the Stats placeholder line with:

```tsx
<Route path="/stats" element={<StatsScreen />} />
```

And add the import at the top:

```tsx
import { StatsScreen } from './screens/stats/stats';
```

- [ ] **Step 4: Run dev server; create 2 habits, toggle some days, check Stats**

```bash
npm run dev
```

Expected: calendar dots appear on days with completions; tapping a day opens sheet and toggles persist; month navigation works; summary bars render.

- [ ] **Step 5: Commit**

```bash
git add src/screens/stats/ src/app.tsx
git commit -m "feat(screens): Stats screen with month calendar + day detail"
```

---

## Task 22: Heatmap + History screen

**Files:**
- Create: `src/components/heatmap/heatmap.tsx`, `.module.css`
- Create: `src/screens/history/history.tsx`, `.module.css`
- Modify: `src/app.tsx`

- [ ] **Step 1: Write `src/components/heatmap/heatmap.module.css`**

```css
.scroller { overflow-x: auto; padding: 4px 0 12px; }
.grid {
  display: grid;
  grid-template-rows: repeat(7, 12px);
  grid-auto-flow: column;
  gap: 3px;
  padding: 2px;
}
.sq {
  width: 12px; height: 12px;
  border-radius: 2px;
  background: var(--bg-subtle);
  border: none;
  padding: 0;
}
.sq[data-filled="true"] {
  background: var(--habit-color);
}
```

- [ ] **Step 2: Write `src/components/heatmap/heatmap.tsx`**

```tsx
import { addDays, dayKey, startOfWeek, type WeekStart } from '../../domain/dates';
import styles from './heatmap.module.css';

interface Props {
  today: Date;
  weeks: number;
  weekStart: WeekStart;
  completions: Set<string>;
  colorKey: string;
  onClickDay?: (day: string) => void;
}

export function Heatmap({ today, weeks, weekStart, completions, colorKey, onClickDay }: Props) {
  const current = startOfWeek(today, weekStart);
  const start = addDays(current, -7 * (weeks - 1));

  const squares: { key: string; day: string; isFuture: boolean }[] = [];
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < 7; d++) {
      const date = addDays(addDays(start, 7 * w), d);
      const k = dayKey(date);
      squares.push({ key: k, day: k, isFuture: k > dayKey(today) });
    }
  }

  return (
    <div className={styles.scroller} data-color={colorKey}>
      <div className={styles.grid} style={{ gridTemplateColumns: `repeat(${weeks}, 12px)` }}>
        {squares.map((s) => (
          <button
            key={s.key}
            type="button"
            className={styles.sq}
            data-filled={!s.isFuture && completions.has(s.day)}
            disabled={s.isFuture}
            onClick={() => onClickDay && onClickDay(s.day)}
            aria-label={s.day}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Write `src/screens/history/history.module.css`**

```css
.screen { display: flex; flex-direction: column; }
.header { padding: 14px 20px 12px; border-bottom: 0.5px solid var(--border-subtle); }
.title { font-size: 20px; font-weight: 500; color: var(--gray-900); }

.filters { display: flex; gap: 6px; padding: 12px 16px 4px; flex-wrap: wrap; }
.chip {
  padding: 6px 10px;
  border-radius: var(--radius-full);
  border: 0.5px solid var(--border-subtle);
  background: var(--bg-card);
  font-size: 12px;
  color: var(--gray-600);
}
.chip[aria-pressed="true"] { background: var(--habit-tint); color: var(--habit-strong); border-color: var(--habit-color); }

.block { padding: 12px 16px; }
.blockTitle { font-size: 13px; font-weight: 500; color: var(--gray-900); margin-bottom: 4px; }
.blockSub   { font-size: 11px; color: var(--gray-400); margin-bottom: 6px; }
```

- [ ] **Step 4: Write `src/screens/history/history.tsx`**

```tsx
import { useEffect, useMemo, useState } from 'react';
import { Heatmap } from '../../components/heatmap/heatmap';
import { DayDetailSheet } from '../../components/day-detail-sheet/day-detail-sheet';
import { useHabits } from '../../hooks/use-habits';
import { useSettings } from '../../hooks/use-settings';
import {
  listCompletionsForHabit,
  listCompletionsForDay,
  toggleCompletion,
} from '../../db/queries';
import styles from './history.module.css';

const WEEKS = 12;

export function HistoryScreen() {
  const today = useMemo(() => new Date(), []);
  const { habits } = useHabits();
  const { settings } = useSettings();

  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [perHabit, setPerHabit] = useState<Record<string, Set<string>>>({});

  useEffect(() => {
    setSelected(new Set(habits.map((h) => h.id)));
  }, [habits]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const entries = await Promise.all(
        habits.map(async (h) => [h.id, new Set(await listCompletionsForHabit(h.id))] as const),
      );
      if (!cancelled) {
        const next: Record<string, Set<string>> = {};
        for (const [id, set] of entries) next[id] = set;
        setPerHabit(next);
      }
    })();
    return () => { cancelled = true; };
  }, [habits]);

  const [daySheet, setDaySheet] = useState<string | null>(null);
  const [dayDone, setDayDone] = useState<Set<string>>(new Set());

  async function openDay(day: string) {
    setDaySheet(day);
    setDayDone(new Set(await listCompletionsForDay(day)));
  }

  async function toggleOnDay(habitId: string) {
    if (!daySheet) return;
    await toggleCompletion(habitId, daySheet);
    const refreshed = await listCompletionsForHabit(habitId);
    setPerHabit((prev) => ({ ...prev, [habitId]: new Set(refreshed) }));
    setDayDone((prev) => {
      const next = new Set(prev);
      if (next.has(habitId)) next.delete(habitId); else next.add(habitId);
      return next;
    });
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <div className={styles.title}>History</div>
      </div>

      <div className={styles.filters}>
        {habits.map((h) => (
          <button
            key={h.id}
            type="button"
            className={styles.chip}
            data-color={h.colorKey}
            aria-pressed={selected.has(h.id)}
            onClick={() => setSelected((prev) => {
              const next = new Set(prev);
              if (next.has(h.id)) next.delete(h.id); else next.add(h.id);
              return next;
            })}
          >
            {h.icon} {h.name}
          </button>
        ))}
      </div>

      {habits.filter((h) => selected.has(h.id)).map((h) => (
        <div key={h.id} className={styles.block}>
          <div className={styles.blockTitle}>{h.icon} {h.name}</div>
          <div className={styles.blockSub}>Last {WEEKS} weeks</div>
          <Heatmap
            today={today}
            weeks={WEEKS}
            weekStart={settings.weekStartsOn}
            completions={perHabit[h.id] ?? new Set()}
            colorKey={h.colorKey}
            onClickDay={openDay}
          />
        </div>
      ))}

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
```

- [ ] **Step 5: Wire History route in `src/app.tsx`**

Add import:

```tsx
import { HistoryScreen } from './screens/history/history';
```

Replace History placeholder with `<Route path="/history" element={<HistoryScreen />} />`.

- [ ] **Step 6: Run dev server and verify heatmap**

```bash
npm run dev
```

Expected: History tab shows one heatmap per habit; filled squares match completions; tapping a square opens the day detail sheet.

- [ ] **Step 7: Commit**

```bash
git add src/components/heatmap/ src/screens/history/ src/app.tsx
git commit -m "feat(screens): History screen with per-habit heatmap"
```

---

## Task 23: Profile screen (with export/import/reset)

**Files:**
- Create: `src/screens/profile/profile.tsx`, `.module.css`
- Create: `src/db/backup.ts`
- Modify: `src/app.tsx`

- [ ] **Step 1: Write `src/db/backup.ts`**

```ts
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
```

- [ ] **Step 2: Write `src/screens/profile/profile.module.css`**

```css
.screen { display: flex; flex-direction: column; padding-bottom: 24px; }
.header { padding: 14px 20px 12px; border-bottom: 0.5px solid var(--border-subtle); }
.title { font-size: 20px; font-weight: 500; color: var(--gray-900); }

.section { padding: 16px 20px; }
.sectionTitle {
  font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .08em;
  color: var(--gray-400); margin-bottom: 12px;
}

.row {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 0;
  border-bottom: 0.5px solid var(--border-subtle);
}
.row:last-child { border-bottom: none; }
.label { font-size: 14px; color: var(--gray-800); }
.value { font-size: 13px; color: var(--gray-400); }

.btnRow { display: flex; gap: 8px; margin-top: 8px; }
.btn {
  flex: 1;
  padding: 10px;
  border-radius: var(--radius-md);
  font-size: 14px;
  background: var(--bg-subtle);
  color: var(--gray-800);
  border: none;
}
.btn.danger { background: var(--red-50); color: var(--red-600); }

.about { font-size: 11px; color: var(--gray-400); text-align: center; padding: 16px; }

.avatarRow { display: flex; align-items: center; gap: 12px; }
.avatar {
  width: 48px; height: 48px; border-radius: 50%;
  background: var(--green-100); color: var(--green-600);
  display: flex; align-items: center; justify-content: center;
  font-size: 18px; font-weight: 500;
}
.nameInput {
  flex: 1;
  border: 0.5px solid var(--gray-200);
  border-radius: var(--radius-md);
  padding: 8px 12px;
  font-size: 15px;
}
```

- [ ] **Step 3: Write `src/screens/profile/profile.tsx`**

```tsx
import { useRef, useState } from 'react';
import { SegmentedControl } from '../../components/segmented-control/segmented-control';
import { ConfirmDialog } from '../../components/confirm-dialog/confirm-dialog';
import { useSettings } from '../../hooks/use-settings';
import { exportAll, importAll, resetAll } from '../../db/backup';
import styles from './profile.module.css';

export function ProfileScreen() {
  const { settings, update } = useSettings();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<object | null>(null);
  const [confirmReset, setConfirmReset] = useState<'once' | 'twice' | null>(null);
  const [nameDraft, setNameDraft] = useState(settings.userName ?? '');

  async function handleExport() {
    const blob = await exportAll();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleImportPick() {
    fileRef.current?.click();
  }

  async function onFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    try {
      setPendingImport(JSON.parse(text));
    } catch {
      alert('Not a valid JSON backup file.');
    }
  }

  async function confirmImport() {
    if (!pendingImport) return;
    try {
      await importAll(pendingImport);
      setPendingImport(null);
      window.location.reload();
    } catch (err) {
      alert((err as Error).message);
    }
  }

  async function confirmFinalReset() {
    await resetAll();
    window.location.reload();
  }

  return (
    <div className={styles.screen}>
      <div className={styles.header}>
        <div className={styles.title}>Profile</div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>You</div>
        <div className={styles.avatarRow}>
          <div className={styles.avatar}>
            {(settings.userName?.trim().slice(0, 2).toUpperCase()) || '·'}
          </div>
          <input
            className={styles.nameInput}
            value={nameDraft}
            placeholder="Display name"
            onChange={(e) => setNameDraft(e.target.value)}
            onBlur={() => update({ userName: nameDraft.trim() || null })}
          />
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>Preferences</div>
        <div className={styles.row}>
          <span className={styles.label}>Theme</span>
          <div style={{ width: 220 }}>
            <SegmentedControl<'system' | 'light' | 'dark'>
              value={settings.theme}
              onChange={(v) => update({ theme: v })}
              options={[
                { value: 'system', label: 'System' },
                { value: 'light', label: 'Light' },
                { value: 'dark', label: 'Dark' },
              ]}
            />
          </div>
        </div>
        <div className={styles.row}>
          <span className={styles.label}>Week starts on</span>
          <div style={{ width: 220 }}>
            <SegmentedControl<'mon' | 'sun'>
              value={settings.weekStartsOn}
              onChange={(v) => update({ weekStartsOn: v })}
              options={[
                { value: 'mon', label: 'Monday' },
                { value: 'sun', label: 'Sunday' },
              ]}
            />
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <div className={styles.sectionTitle}>Data</div>
        <div className={styles.btnRow}>
          <button type="button" className={styles.btn} onClick={handleExport}>Export</button>
          <button type="button" className={styles.btn} onClick={handleImportPick}>Import</button>
        </div>
        <div className={styles.btnRow}>
          <button type="button" className={`${styles.btn} ${styles.danger}`} onClick={() => setConfirmReset('once')}>
            Reset all data
          </button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          onChange={onFilePicked}
        />
      </div>

      <div className={styles.about}>HabitFlow · local-first · v0.1.0</div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace all data?"
        body="Importing overwrites every habit, completion, and setting. This cannot be undone."
        tone="danger"
        confirmLabel="Replace"
        onConfirm={confirmImport}
        onCancel={() => setPendingImport(null)}
      />

      <ConfirmDialog
        open={confirmReset === 'once'}
        title="Reset all data?"
        body="This deletes every habit and completion. You'll start over."
        tone="danger"
        confirmLabel="Continue"
        onConfirm={() => setConfirmReset('twice')}
        onCancel={() => setConfirmReset(null)}
      />
      <ConfirmDialog
        open={confirmReset === 'twice'}
        title="Really reset?"
        body="Last chance. Export first if you want a backup."
        tone="danger"
        confirmLabel="Delete everything"
        onConfirm={confirmFinalReset}
        onCancel={() => setConfirmReset(null)}
      />
    </div>
  );
}
```

- [ ] **Step 4: Wire Profile route in `src/app.tsx`**

Add import and replace placeholder:

```tsx
import { ProfileScreen } from './screens/profile/profile';
// ...
<Route path="/profile" element={<ProfileScreen />} />
```

- [ ] **Step 5: Run dev server; export, reset, re-import**

```bash
npm run dev
```

Expected: Export downloads a JSON file; Reset wipes; Import reloads the app with restored data.

- [ ] **Step 6: Commit**

```bash
git add src/screens/profile/ src/db/backup.ts src/app.tsx
git commit -m "feat(screens): Profile screen with export/import/reset"
```

---

## Task 24: Onboarding flow

**Files:**
- Create: `src/screens/onboarding/onboarding.tsx`, `.module.css`
- Modify: `src/app.tsx`

- [ ] **Step 1: Write `src/screens/onboarding/onboarding.module.css`**

```css
.screen {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  padding: 32px 24px;
  background: linear-gradient(135deg, var(--green-900) 0%, var(--green-600) 100%);
  color: #fff;
}

.brand {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  opacity: .8;
  letter-spacing: .1em;
  text-transform: uppercase;
}

.title { font-size: 32px; font-weight: 700; margin-top: auto; line-height: 1.2; }
.sub { font-size: 16px; opacity: .85; margin-top: 8px; margin-bottom: 24px; }

.actions { display: flex; gap: 8px; margin-top: 16px; }
.btn {
  flex: 1;
  padding: 14px;
  border-radius: var(--radius-md);
  font-size: 15px;
  font-weight: 500;
  border: none;
}
.btn.primary { background: #fff; color: var(--green-600); }
.btn.ghost { background: transparent; color: #fff; border: 1px solid rgba(255,255,255,.4); }

.seedCards { display: flex; flex-direction: column; gap: 12px; margin-top: auto; margin-bottom: 16px; }
.seedCard {
  background: rgba(255,255,255,.1);
  border: 1px solid rgba(255,255,255,.2);
  border-radius: var(--radius-lg);
  padding: 20px;
  color: #fff;
  text-align: left;
}
.seedTitle { font-size: 18px; font-weight: 600; margin-bottom: 4px; }
.seedBody  { font-size: 13px; opacity: .85; }
```

- [ ] **Step 2: Write `src/screens/onboarding/onboarding.tsx`**

```tsx
import { useState } from 'react';
import { insertHabit } from '../../db/queries';
import type { Habit } from '../../db/types';
import styles from './onboarding.module.css';

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const SAMPLE_HABITS: Omit<Habit, 'id' | 'createdAt'>[] = [
  { name: 'Outside Food', icon: '🍔', colorKey: 'amber', frequency: { kind: 'daily' }, sortOrder: 0, archivedAt: null },
  { name: 'Gym',          icon: '💪', colorKey: 'green', frequency: { kind: 'weekly_n', n: 4 }, sortOrder: 1, archivedAt: null },
];

interface Props {
  onComplete: () => Promise<void>;
}

export function OnboardingScreen({ onComplete }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);

  async function finish(seed: boolean) {
    if (busy) return;
    setBusy(true);
    if (seed) {
      for (const h of SAMPLE_HABITS) {
        await insertHabit({ ...h, id: uuid(), createdAt: new Date().toISOString() });
      }
    }
    await onComplete();
  }

  if (step === 1) {
    return (
      <div className={styles.screen}>
        <div className={styles.brand}>HabitFlow</div>
        <div style={{ flex: 1 }} />
        <div className={styles.title}>Track the habits that shape your days.</div>
        <div className={styles.sub}>Quick toggles, streak math done for you, everything stays on your phone.</div>
        <div className={styles.actions}>
          <button type="button" className={`${styles.btn} ${styles.primary}`} onClick={() => setStep(2)}>
            Next
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.screen}>
      <div className={styles.brand}>HabitFlow</div>
      <div className={styles.title} style={{ marginTop: 32 }}>Start with examples?</div>
      <div className={styles.sub}>You can change or delete them anytime.</div>
      <div className={styles.seedCards}>
        <button type="button" className={styles.seedCard} onClick={() => finish(true)} disabled={busy}>
          <div className={styles.seedTitle}>Use sample habits</div>
          <div className={styles.seedBody}>Outside Food 🍔 · Daily · Gym 💪 · 4× per week</div>
        </button>
        <button type="button" className={styles.seedCard} onClick={() => finish(false)} disabled={busy}>
          <div className={styles.seedTitle}>Start blank</div>
          <div className={styles.seedBody}>Add your own habits from scratch.</div>
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Update `src/app.tsx` to gate on `onboarded_at`**

Add imports:

```tsx
import { OnboardingScreen } from './screens/onboarding/onboarding';
import { HistoryScreen } from './screens/history/history';
import { ProfileScreen } from './screens/profile/profile';
import { useSettings } from './hooks/use-settings';
```

Replace the existing `Shell()` with:

```tsx
function Shell() {
  const { habits, create, update, archive } = useHabits();
  const { settings, update: updateSettings, loading: settingsLoading } = useSettings();
  const [sheet, setSheet] = useState<{ mode: 'create' } | { mode: 'edit'; habitId: string } | null>(null);

  const editingHabit = sheet?.mode === 'edit' ? habits.find((h) => h.id === sheet.habitId) : undefined;

  if (settingsLoading) {
    return <div className="app-shell" style={{ padding: 24 }}>Loading…</div>;
  }
  if (!settings.onboardedAt) {
    return (
      <OnboardingScreen
        onComplete={async () => {
          await updateSettings({ onboardedAt: new Date().toISOString() });
        }}
      />
    );
  }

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
            <Route path="/profile" element={<ProfileScreen />} />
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
```

- [ ] **Step 4: Run dev server. Visit Profile, click Reset, confirm twice. The onboarding screen should appear.**

```bash
npm run dev
```

Expected: after reset, the app shows the Welcome screen, then the seed choice, then lands on Today. Choosing "Use sample habits" creates the two habits.

- [ ] **Step 5: Commit**

```bash
git add src/screens/onboarding/ src/app.tsx
git commit -m "feat(onboarding): two-screen welcome + seed choice"
```

---

## Task 25: PWA manifest + service worker + icons

**Files:**
- Create: `src/assets/icon.svg`, `public/apple-touch-icon-180.png`, `public/apple-touch-icon-120.png`, `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png`
- Modify: `vite.config.ts`, `src/main.tsx`, `index.html`

- [ ] **Step 1: Write `src/assets/icon.svg`** (a minimal brand mark: green rounded square with a white checkmark)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="112" fill="#1D9E75"/>
  <path d="M140 270 L230 360 L380 180" stroke="white" stroke-width="48" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
</svg>
```

- [ ] **Step 2: Generate PNG icons from the SVG**

```bash
npx --yes sharp-cli@^5 -i src/assets/icon.svg -o public/icon-192.png resize 192 192
npx --yes sharp-cli@^5 -i src/assets/icon.svg -o public/icon-512.png resize 512 512
npx --yes sharp-cli@^5 -i src/assets/icon.svg -o public/icon-maskable-512.png resize 512 512
npx --yes sharp-cli@^5 -i src/assets/icon.svg -o public/apple-touch-icon-180.png resize 180 180
npx --yes sharp-cli@^5 -i src/assets/icon.svg -o public/apple-touch-icon-120.png resize 120 120
cp src/assets/icon.svg public/icon.svg
```

Expected: five PNGs + icon.svg exist under `public/`.

- [ ] **Step 3: Update `vite.config.ts` to register `vite-plugin-pwa`**

```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.svg',
        'apple-touch-icon-180.png',
        'apple-touch-icon-120.png',
      ],
      manifest: {
        name: 'HabitFlow',
        short_name: 'HabitFlow',
        description: 'Local-first habit tracker.',
        start_url: '/today',
        scope: '/',
        display: 'standalone',
        background_color: '#f0efeb',
        theme_color: '#1D9E75',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,wasm}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  worker: { format: 'es' },
  optimizeDeps: { exclude: ['@sqlite.org/sqlite-wasm'] },
});
```

- [ ] **Step 4: Register the service worker in `src/main.tsx`**

```tsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import './styles/tokens.css';
import './styles/globals.css';

registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

- [ ] **Step 5: Add `virtual:pwa-register` to `tsconfig.app.json` types**

Edit the `types` array in `tsconfig.app.json`:

```json
"types": ["vite/client", "vitest/globals", "vite-plugin-pwa/client"]
```

- [ ] **Step 6: Build and preview**

```bash
npm run build
npm run preview
```

Expected: build completes without errors; preview shows the installed SW in DevTools → Application → Service Workers; manifest visible in Application → Manifest with correct icons.

- [ ] **Step 7: Commit**

```bash
git add src/assets/ public/ vite.config.ts src/main.tsx tsconfig.app.json
git commit -m "feat(pwa): manifest, service worker, icons"
```

---

## Task 26: Vercel deployment config

**Files:**
- Create: `vercel.json`, `.vercelignore`

- [ ] **Step 1: Write `vercel.json`**

```json
{
  "buildCommand": "npm run build",
  "outputDirectory": "dist",
  "framework": "vite",
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Cross-Origin-Opener-Policy", "value": "same-origin" },
        { "key": "Cross-Origin-Embedder-Policy", "value": "require-corp" }
      ]
    },
    {
      "source": "/manifest.webmanifest",
      "headers": [{ "key": "Content-Type", "value": "application/manifest+json" }]
    }
  ],
  "rewrites": [
    { "source": "/((?!.*\\..*|api).*)", "destination": "/index.html" }
  ]
}
```

- [ ] **Step 2: Write `.vercelignore`**

```
docs/
mockups/
*.md
```

- [ ] **Step 3: Deploy to Vercel**

```bash
npx --yes vercel@latest deploy --prod
```

Follow the CLI prompts. Accept the Vite framework preset when offered.

Expected: a production URL is returned; opening it loads HabitFlow.

- [ ] **Step 4: Commit**

```bash
git add vercel.json .vercelignore
git commit -m "chore: vercel deployment config"
```

---

## Task 27: Manual verification checklist

**No code changes.** Walk through each step and mark it done when verified. If any fails, open an issue / TODO and fix before declaring v1 complete.

- [ ] **Step 1: iOS install** — Open the Vercel URL in Safari on iPhone. Share → Add to Home Screen. Launch the new app icon. Confirm it opens chromeless (no Safari UI) and routes to Today.

- [ ] **Step 2: Android install** — Open the Vercel URL in Chrome on Android. Three-dot menu → Add to Home screen. Launch from the home screen. Confirm chromeless launch and Today route.

- [ ] **Step 3: Offline mode** — With the installed app open, enable airplane mode. Create a habit, toggle it, navigate tabs. Confirm everything works.

- [ ] **Step 4: Persistence** — Kill the app. Reopen. Confirm the habit and completion created in step 3 are still there.

- [ ] **Step 5: Safari OPFS fallback** — On a browser without OPFS (e.g. Safari 16 or Firefox if the test flag is off), open the site. Confirm data still persists through a full reload (falls through to the IDB VFS).

- [ ] **Step 6: Backup round-trip** — Profile → Export. Profile → Reset. Confirm the empty state. Profile → Import the saved file. Confirm habits, completions, and settings return identically.

- [ ] **Step 7: Frequency semantics** —
  - Create a "Weekdays" habit. Mark Mon–Fri; confirm streak = 5 on Friday. Skip the weekend, mark Mon; confirm streak = 6 (Sat/Sun skipped).
  - Create a "4× per week" habit. Mark any 4 days in the current week; confirm streak = 1, subtitle "4 of 4 this week", week strip shows 4 cells filled.

- [ ] **Step 8: Stats month navigation** — Navigate back two months; confirm dots show past completions; future-month dates render dimmed.

- [ ] **Step 9: History heatmap** — Confirm 12 weeks of squares render; filled squares correspond to your completions; filter chips toggle visibility.

- [ ] **Step 10: All tests + typecheck pass**

```bash
npm run typecheck && npm test
```

Expected: exit code 0 on both.

- [ ] **Step 11: Tag v0.1.0**

```bash
git tag v0.1.0
```

---

## Done

HabitFlow v1 is complete when all 27 tasks are checked off, the Vercel deploy is live, and every box in Task 27 is ticked.
