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
