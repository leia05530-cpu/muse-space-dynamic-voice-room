DROP TABLE IF EXISTS entries;
--> statement-breakpoint
DROP TABLE IF EXISTS entry_details;
--> statement-breakpoint
CREATE TABLE settings (
  id INTEGER PRIMARY KEY,
  char_name TEXT NOT NULL,
  user_call TEXT NOT NULL,
  personality TEXT NOT NULL,
  hair_color TEXT NOT NULL,
  outfit_color TEXT NOT NULL,
  voice_rate REAL NOT NULL,
  voice_pitch REAL NOT NULL,
  tts_enabled INTEGER NOT NULL,
  setup_done INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE custom_lines (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  tag TEXT NOT NULL,
  expression TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE speak_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  source TEXT NOT NULL,
  expression TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
