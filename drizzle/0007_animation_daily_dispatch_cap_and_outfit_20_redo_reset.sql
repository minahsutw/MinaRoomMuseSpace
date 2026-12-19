CREATE TABLE animation_dispatches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  outfit_id INTEGER NOT NULL,
  is_redo INTEGER NOT NULL DEFAULT 0,
  taipei_date TEXT NOT NULL,
  dispatched_at INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX animation_dispatches_taipei_date_idx ON animation_dispatches (taipei_date);
--> statement-breakpoint
INSERT INTO animation_dispatches (outfit_id, is_redo, taipei_date, dispatched_at)
SELECT
  outfit_id,
  CASE WHEN redo_status IS NOT NULL THEN 1 ELSE 0 END,
  date('now', '+8 hours'),
  updated_at
FROM outfit_animations
WHERE date(updated_at / 1000, 'unixepoch', '+8 hours') = date('now', '+8 hours')
   OR (redo_updated_at IS NOT NULL
       AND date(redo_updated_at / 1000, 'unixepoch', '+8 hours') = date('now', '+8 hours'));
--> statement-breakpoint
UPDATE outfit_animations
SET redo_attempts = 0,
    redo_last_error = NULL,
    redo_status = CASE WHEN redo_status = 'pending' THEN 'pending' ELSE 'queued' END,
    redo_updated_at = CASE
      WHEN redo_status = 'pending' THEN redo_updated_at
      ELSE CAST(strftime('%s', 'now') AS INTEGER) * 1000
    END
WHERE outfit_id = 20 AND redo_status IS NOT NULL;
