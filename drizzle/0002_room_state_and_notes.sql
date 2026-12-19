DROP TABLE entries;
--> statement-breakpoint
DROP TABLE entry_details;
--> statement-breakpoint
CREATE TABLE room_state (
  id INTEGER PRIMARY KEY,
  time_of_day TEXT NOT NULL DEFAULT 'day',
  hearts INTEGER NOT NULL DEFAULT 0,
  visits INTEGER NOT NULL DEFAULT 0,
  youtube_id TEXT,
  updated_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE notes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  text TEXT NOT NULL,
  reply TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
