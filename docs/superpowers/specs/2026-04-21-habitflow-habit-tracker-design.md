# HabitFlow — Habit Flow Tracker — Design Spec

**Date:** 2026-04-21
**Status:** Approved for planning
**Design system:** `docs/habitflow_design_system.html` (v1.0)
**Mockups:** `mockups/habit_tracker_mockup.html` (Today view), `mockups/habit_tracker_monthly_view.html` (Stats view)

## 1. Overview

HabitFlow is a local-first, mobile-first habit tracker delivered as an installable PWA. Users "Add to Home Screen" and launch a chromeless app that stores all data on-device in a browser-resident SQLite database. There is no server, no account, no sync.

### Goals
- Lightweight daily ritual: open, toggle today's habits, close.
- Accurate frequency-aware streaks and stats (not just naive day counts).
- Full offline support.
- Install story that works on iOS Safari, Android Chrome, desktop Chrome/Edge.

### Non-goals (v1)
- Cross-device sync / accounts.
- Reminders / push notifications.
- Actual dark-mode color rollout (toggle persists, palette swap deferred to v2).
- Internationalization beyond device-locale date formatting.

## 2. Architecture

### Tech stack
- **Build:** Vite 5 + React 18 + TypeScript.
- **Routing:** `react-router` v6.
- **State:** local React state and custom hooks (`useHabits`, `useCompletions`) that read/write through the DB client. The SQLite database is the single source of truth; no external state library.
- **Storage:** `@sqlite.org/sqlite-wasm` running in a Web Worker. OPFS VFS primary; IndexedDB-backed VFS fallback for browsers without OPFS.
- **Styling:** CSS variables ported from `habitflow_design_system.html` plus per-component CSS Modules. No CSS framework.
- **Icons:** native emoji for habit icons; `lucide-react` for UI glyphs.
- **PWA:** `vite-plugin-pwa` (Workbox `GenerateSW`, `autoUpdate`).
- **Testing:** Vitest + `@testing-library/react` + happy-dom.

### Deployment
- Single-package repo deployed to Vercel (preset: Vite, build: `npm run build`, output: `dist`).
- No environment variables, no API routes, no serverless functions.
- Preview deploys per PR, production on `main`.
- Existing `docs/` and `mockups/` directories are unaffected by the build.

### Data persistence model
- All reads and writes go through the Worker via `src/db/client.ts`.
- Worker owns a single open database handle; main thread posts typed messages.
- Writes are single-statement or wrapped in a `tx()` helper that issues `BEGIN`/`COMMIT` in the Worker.
- On first paint, the app renders a skeleton Today screen; hydrates when the Worker reports ready and the first query resolves.

### Directory layout
```
src/
  db/
    worker.ts           # sqlite-wasm worker entry
    client.ts           # main-thread API: query(), exec(), tx()
    schema.sql          # CREATE TABLE statements
    migrations.ts       # versioned migrations runner
    queries.ts          # typed query functions
  domain/
    streak.ts           # streak calc — pure, fully unit-tested
    frequency.ts        # "is today a required day?" semantics
    dates.ts            # date helpers (ISO day keys, week boundaries)
  components/
    habit-card/
    bottom-sheet/
    week-strip/
    month-calendar/
    nav-bar/
    emoji-picker/
    color-picker/
    frequency-picker/
    segmented-control/
    confirm-dialog/
  screens/
    today/
    stats/
    history/
    profile/
    onboarding/
  hooks/
    use-habits.ts
    use-completions.ts
    use-settings.ts
  app.tsx
  main.tsx
  styles/
    tokens.css          # design system variables
    globals.css
  assets/
    icon.svg            # source for PWA icons
```

## 3. Data model

```sql
CREATE TABLE habits (
  id           TEXT PRIMARY KEY,          -- uuid v4
  name         TEXT NOT NULL,
  icon         TEXT NOT NULL,             -- emoji
  color_key    TEXT NOT NULL,             -- 'green' | 'amber' | 'coral' | 'blue' | 'red' | 'teal'
  frequency    TEXT NOT NULL,             -- 'daily' | 'weekdays' | 'weekly_n'
  frequency_n  INTEGER,                   -- NULL unless frequency='weekly_n'
  sort_order   INTEGER NOT NULL,
  archived_at  TEXT,                      -- ISO timestamp; NULL = active
  created_at   TEXT NOT NULL
);

CREATE TABLE completions (
  habit_id   TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  day        TEXT NOT NULL,               -- 'YYYY-MM-DD' in user's local TZ
  created_at TEXT NOT NULL,
  PRIMARY KEY (habit_id, day)
);
CREATE INDEX idx_completions_day ON completions(day);

CREATE TABLE settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
-- keys: 'user_name', 'onboarded_at', 'theme' ('light' | 'dark' | 'system'),
--       'week_starts_on' ('mon' | 'sun'), 'schema_version'
```

### Design choices
- Completions are presence/absence rows, not a boolean column. Toggling off = `DELETE`; toggling on = `INSERT OR IGNORE`.
- `archived_at` enables soft-delete so historical streaks and calendar dots survive. Hard-delete is available from the edit sheet and cascades to completions.
- `color_key` stores a palette key, not a hex code, so a future dark palette can re-map keys to new values.
- `day` is stored as `YYYY-MM-DD` in the user's local time zone at the moment of the toggle. This keeps daily boundaries intuitive and avoids TZ drift inside a single device.

## 4. Screens

### 4.1 Today (`/today`)

Mirrors `mockups/habit_tracker_mockup.html`.

- **Header:** date greeting (e.g., "Tuesday, 21 Apr"), title "My Habits", avatar circle with initials from `settings.user_name` (neutral glyph if unset).
- **Week strip:** seven day-chips for the current week. States: `.past`, `.today`, future (dimmed, non-interactive). Tapping a past day or today sets a "focal day" — habit toggles on the cards write to that day. Future days are not tappable.
- **Habit list:** one `HabitCard` per active habit, containing:
  - Tinted icon square (color from `color_key`, emoji from `icon`).
  - Name + dynamic subtitle ("Completed today" / "Not marked today" / "3 of 4 this week" depending on state and frequency).
  - Toggle button that fills with `color_key` when on.
  - Weekly dot strip (see §5 for per-frequency rules).
  - Stats row: `this week`, `this month`, `day streak`.
- **"+ Add new habit"** button below the list opens the Add/Edit bottom sheet.
- **Empty state** (when no active habits): centered friendly copy plus the "+ Add new habit" CTA. No illustrations.

### 4.2 Stats (`/stats`)

Mirrors `mockups/habit_tracker_monthly_view.html`.

- Header: "← Today" back-link that switches tab to Today; month navigator `‹ April 2026 ›`.
- Legend: one chip per active habit (colored dot + name).
- **Calendar grid:** 7-column, aspect-ratio cells. Each cell shows the date number and up to N colored dots (one per completed habit that day). Future dates dimmed and non-interactive. Today outlined.
- Tapping a cell opens the **Day Detail** bottom sheet listing every habit for that day with a toggle. Retroactive edits work here.
- **Streak pills** for each habit below the grid.
- **Summary cards** per habit: count + progress bar (see §5 for denominator rules).

### 4.3 History (`/history`)

Chronological log, a heatmap complement to the grid-style Stats view.

- Header: "History".
- Filter chips at the top to show/hide specific habits.
- **Per-habit heatmap:** each active habit has a 12-week horizontally-scrollable strip of GitHub-style squares colored with the habit's color. Opacity scales with completion ratio relative to the habit's frequency target for that week. Leftmost visible week is labeled; scrolling left reveals older weeks.
- Tapping a square opens the Day Detail sheet.

### 4.4 Profile (`/profile`)

- **Avatar + name row** — tap to edit display name in a bottom sheet.
- **Preferences section:**
  - Theme segmented control: `System / Light / Dark`.
  - Week starts on: `Monday / Sunday`.
- **Data section:**
  - Export — triggers download of a `.json` blob containing `habits`, `completions`, and `settings` rows plus a schema version.
  - Import — file picker; after a confirm dialog, replaces all tables with the file's contents.
  - Reset all data — double-confirm destructive action that drops and recreates all tables.
- **About footer:** app version, "HabitFlow · local-first".

### 4.5 Onboarding (`/onboarding`)

Shown whenever `settings.onboarded_at` is NULL. Two screens, with a "Skip" affordance.

1. **Welcome:** brand lockup, one-line value prop ("Track the habits that shape your days."), "Next" button.
2. **Seed choice:** "Start with examples?" — two large cards:
   - "Use sample habits" — pre-creates `Outside Food 🍔` (amber, Daily) and `Gym 💪` (green, 4× per week).
   - "Start blank" — creates nothing.
   Both cards set `onboarded_at` and route to `/today`.

## 5. Frequency & streak semantics

### 5.1 Concepts

A **required day** is a day on which the user expects themselves to complete the habit.
- `daily` → every day is required.
- `weekdays` → Mon–Fri required; Sat/Sun are optional.
- `weekly_n` → no single day is required; the week has a target of N completions.

A **completion** is a row in `completions` for `(habit_id, day)`.

A **week** boundary respects `settings.week_starts_on` (Monday default, Sunday opt-in).

### 5.2 Weekly dot strip (Today screen)

- `daily`: seven cells; filled in color when done, gray when missed, outlined for today.
- `weekdays`: Mon–Fri behave like `daily`; Sat/Sun render at 40% opacity. Completions on Sat/Sun fill the cell in full color as a bonus but do not count as misses when empty.
- `weekly_n`: cells are order-agnostic progress indicators, not day-of-week slots. The number of cells filled left-to-right equals the count of completions in the current week (capped at 7). Remaining cells stay gray. Today's position in the week gets an outline regardless. Subtitle shows "X of N this week".

### 5.3 Streak

A streak is the count of consecutive qualifying periods ending at today.

- `daily`: a period is a day. Streak breaks on the first past required day with no completion.
- `weekdays`: a period is a weekday. Sat/Sun are skipped when walking backwards. Streak breaks on the first past weekday with no completion.
- `weekly_n`: a period is a week. A past week counts if completions ≥ N. Current week is neutral (never a streak-breaker) while still in progress, and adds +1 once completions ≥ N.

**Grace for today:** today is never counted as a miss until the day ends, so an otherwise-live streak survives "not yet marked today."

### 5.4 Stats denominators

- **"This week" count:** completions this week regardless of frequency.
- **"This month" count:** completions this month regardless of frequency.
- **Monthly summary progress bar:** `completions_this_month / required_days_this_month_up_to_today`.
  - `daily`: denominator = days elapsed in month.
  - `weekdays`: denominator = weekdays elapsed in month.
  - `weekly_n`: denominator = `N × weeks_elapsed_this_month` (partial weeks counted proportionally).

### 5.5 Calendar dot semantics

One dot per completion on that day, regardless of whether the day was required. Required-but-missed days receive no visual penalty — this avoids shaming a legitimate `weekdays` weekend miss.

### 5.6 Implementation

All of §5 lives in `src/domain/streak.ts` and `src/domain/frequency.ts` as pure functions over `(habit, completions[], today, weekStartsOn)`.

## 6. Add/Edit habit bottom sheet

Fixed-position sheet that slides up from the bottom with a scrim overlay. Used in both Add and Edit modes.

- Drag handle + title ("New habit" / "Edit habit").
- **Name** — text input, trimmed, 1–40 chars, required.
- **Icon** — horizontal emoji picker with a curated set of ~30 emojis; scrollable; current selection highlighted.
- **Color** — row of six color swatches: green, amber, coral, blue, red, teal.
- **Frequency** — segmented control: `Every day` / `Weekdays` / `X× per week`.
  - Selecting `X× per week` reveals a 1–7 stepper for `frequency_n`.
- **Save** (primary) and **Cancel** (ghost).
- Edit mode only: a destructive **Delete habit** link at the bottom opens a confirm dialog (soft-archive by default; a "Delete permanently" option in the confirm dialog hard-deletes and cascades completions).

## 7. PWA

- **Manifest** (`/manifest.webmanifest`):
  - `name: "HabitFlow"`, `short_name: "HabitFlow"`.
  - `display: "standalone"`.
  - `start_url: "/today"`, `scope: "/"`.
  - `theme_color: "#1D9E75"`, `background_color: "#f0efeb"`.
  - Icons: 192×192 and 512×512 PNGs plus a maskable 512×512 for Android adaptive icons, generated from `src/assets/icon.svg`.
- **Service worker:** `GenerateSW` with `autoUpdate`. App shell (HTML, JS, CSS, wasm binary) precached. No runtime data caching — there is no network data.
- **iOS Add-to-Home-Screen:** `apple-touch-icon` link tags added to `index.html` at 180×180 and 120×120 (manifest alone is insufficient on iOS Safari).
- **First-paint:** skeleton Today screen renders before the DB worker reports ready; hydrates on the first resolved query.

## 8. Testing

### 8.1 Unit tests (Vitest)
- `src/domain/streak.ts` — daily, weekdays, weekly_n; fresh install, 1-day streak, broken-then-resumed, all-time streak, current-week-in-progress, retroactive completion repairing a broken streak.
- `src/domain/frequency.ts` — required-day predicate for each frequency and each day of the week.
- `src/domain/dates.ts` — week boundaries for both `week_starts_on` values, month-elapsed calculations, ISO day-key round trips.

### 8.2 Integration tests (Vitest + happy-dom)
- `src/db/queries.ts` tested against a real in-memory sqlite-wasm instance.
- Scenarios: create habit, toggle completion (on, off, idempotent on, idempotent off), archive preserves completions, hard-delete cascades, migrations run cleanly from an empty DB.

### 8.3 Component smoke tests (Vitest + Testing Library)
- `HabitCard` render states (on, off, weekly-n with partial progress, weekdays with weekend dim).
- `BottomSheet` open, close, scrim click, Esc key.
- `MonthCalendar` month navigation and future-day dimming.

### 8.4 Manual verification checklist

Before declaring v1 done:
1. Build and preview; install to home screen on iOS Safari and Android Chrome.
2. Airplane-mode the device, confirm app opens and toggles persist.
3. Force-quit and reopen the PWA; confirm data is still there (OPFS persistence).
4. Repeat on Safari where OPFS is unavailable (IDB fallback).
5. Export → Reset → Import: confirm round-trip fidelity of habits, completions, and settings.

### 8.5 Not in scope
No E2E (Playwright) tests in v1 — for a local-only app of this size the integration tests already hit the real DB, and the manual checklist covers the device-install dimension Playwright cannot.

## 9. Open assumptions

- Single-user, single-device. There is no conflict resolution because there is no second writer.
- Browser targets: evergreen Chromium, Firefox ≥ 128, Safari ≥ 17 (OPFS + service workers + sufficient IndexedDB). Older Safari falls through to IDB VFS.
- The user's `learning/Tracker` directory is not currently a git repo. This spec is saved as a file; it will be committed when the project is initialized with `git init` during implementation.
