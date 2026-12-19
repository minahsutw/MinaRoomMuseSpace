CREATE TABLE outfit_animations (
  outfit_id INTEGER PRIMARY KEY,
  blob_key TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  motion_label TEXT NOT NULL DEFAULT '',
  last_error TEXT,
  updated_at INTEGER NOT NULL
);
