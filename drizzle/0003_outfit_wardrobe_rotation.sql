ALTER TABLE room_state ADD COLUMN current_outfit INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE room_state ADD COLUMN outfit_history TEXT NOT NULL DEFAULT '[]';
--> statement-breakpoint
CREATE TABLE outfit_images (
  outfit_id INTEGER PRIMARY KEY,
  blob_key TEXT,
  status TEXT NOT NULL DEFAULT 'ready',
  attempts INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
