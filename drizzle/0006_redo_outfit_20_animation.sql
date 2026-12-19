ALTER TABLE outfit_animations ADD COLUMN redo_status TEXT;
--> statement-breakpoint
ALTER TABLE outfit_animations ADD COLUMN redo_attempts INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE outfit_animations ADD COLUMN redo_last_error TEXT;
--> statement-breakpoint
ALTER TABLE outfit_animations ADD COLUMN redo_updated_at INTEGER;
--> statement-breakpoint
INSERT INTO outfit_animations (outfit_id, blob_key, status, attempts, motion_label, last_error, updated_at, redo_status, redo_attempts, redo_last_error, redo_updated_at)
VALUES (20, NULL, 'failed', 0, '點頭・眨眼', NULL, CAST(strftime('%s', 'now') AS INTEGER) * 1000, 'queued', 0, NULL, CAST(strftime('%s', 'now') AS INTEGER) * 1000)
ON CONFLICT(outfit_id) DO UPDATE SET redo_status = 'queued', redo_attempts = 0, redo_last_error = NULL, redo_updated_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000;
