import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const roomState = sqliteTable("room_state", {
  id: integer("id").primaryKey(),
  timeOfDay: text("time_of_day", { enum: ["day", "sunset", "night"] })
    .notNull()
    .default("day"),
  hearts: integer("hearts").notNull().default(0),
  visits: integer("visits").notNull().default(0),
  youtubeId: text("youtube_id"),
  /** Currently worn outfit id (1-50); 0 = none chosen yet. */
  currentOutfit: integer("current_outfit").notNull().default(0),
  /** JSON array of outfit ids already worn this cycle, oldest first. */
  outfitHistory: text("outfit_history").notNull().default("[]"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const notes = sqliteTable("notes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  text: text("text").notNull(),
  reply: text("reply").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/** Generated outfit images cached in blobs; one row per outfit. */
export const outfitImages = sqliteTable("outfit_images", {
  outfitId: integer("outfit_id").primaryKey(),
  blobKey: text("blob_key"),
  status: text("status", { enum: ["ready", "failed"] })
    .notNull()
    .default("ready"),
  attempts: integer("attempts").notNull().default(0),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

/**
 * Per-outfit micro-animation MP4s (real character motion: nodding,
 * blinking, waving, hair swaying — never a whole-frame drift; the room's
 * TV plays a rotating generic program when visible), generated one outfit
 * at a time by a scheduled agent task after all 100 stills exist,
 * starting from outfit 1. The MP4 bytes live in blobs; a failed outfit
 * keeps its still image and records the error for a later retry.
 */
export const outfitAnimations = sqliteTable("outfit_animations", {
  outfitId: integer("outfit_id").primaryKey(),
  blobKey: text("blob_key"),
  status: text("status", { enum: ["pending", "ready", "failed"] })
    .notNull()
    .default("pending"),
  attempts: integer("attempts").notNull().default(0),
  /** The small-action combo designed for this outfit, e.g. 撥頭髮・微笑. */
  motionLabel: text("motion_label").notNull().default(""),
  lastError: text("last_error"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  /**
   * Replacement ("redo") of an already-ready animation the user found
   * unnatural (outfit 20, 2026-12-17). While a redo is queued, pending
   * or failed, status/blobKey keep pointing at the old MP4 so the outfit
   * never loses its animation; only a successful save swaps the file
   * and clears these fields. A redo takes priority over the normal
   * queue once any in-flight generation finishes.
   */
  redoStatus: text("redo_status", { enum: ["queued", "pending", "failed"] }),
  redoAttempts: integer("redo_attempts").notNull().default(0),
  redoLastError: text("redo_last_error"),
  redoUpdatedAt: integer("redo_updated_at", { mode: "timestamp_ms" }),
});

/**
 * One row per micro-animation dispatch (a spawned generation task),
 * used to enforce the official quota of at most 2 dispatches per
 * Asia/Taipei day (user rule, 2026-12-18). A dispatch counts against
 * the day it was spawned whether it succeeds, fails, or never
 * reports back, so failures cannot burn extra quota. The transition
 * migration seeds the ship day's earlier dispatches from existing
 * animation activity so the cap is honoured from the first tick.
 */
export const animationDispatches = sqliteTable("animation_dispatches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  outfitId: integer("outfit_id").notNull(),
  /** 1 when this dispatch was a replacement (redo) of a ready MP4. */
  isRedo: integer("is_redo").notNull().default(0),
  /** Asia/Taipei calendar date of the dispatch, YYYY-MM-DD. */
  taipeiDate: text("taipei_date").notNull(),
  dispatchedAt: integer("dispatched_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
