DELETE FROM outfit_images WHERE outfit_id = 30;
--> statement-breakpoint
DELETE FROM outfit_animations WHERE outfit_id = 30 AND status != 'ready';
