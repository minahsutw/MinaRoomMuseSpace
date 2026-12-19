import {
  defineAction,
  z,
  type ActionsModule,
  type Ctx,
} from "@hatch/space-sdk";
import { desc, eq } from "drizzle-orm";
import * as schema from "./schema";
import {
  BUNDLED_OUTFIT_IDS,
  OUTFITS,
  outfitById,
  outfitMotion,
  outfitPrompt,
  outfitPromptSoft,
  outfitTvProgram,
  outfitVideoPrompt,
} from "./outfits";

const timeOfDay = z.enum(["day", "sunset", "night"]);

/**
 * Micro-animation generation pace: one outfit video at a time, and only
 * after all 100 still images exist (the user's chosen order: stills
 * first, then animations from outfit 1). The official video quota is
 * at most 2 dispatches per Asia/Taipei day (user rule, 2026-12-18,
 * corrected the same day from an earlier 4/day,
 * after every failure turned out to be video_daily_budget_exhausted —
 * the weekly video limit): the 15-minute schedule may only spawn while
 * today's dispatch count is under the cap, a quota failure is never
 * retried the same day, and the queue is strict — a queued replacement
 * (outfit 20) blocks every other outfit until it succeeds, then the
 * lowest-numbered unfinished outfit goes next, so failed outfits are
 * retried in order and no number is skipped. There is deliberately no
 * attempt cap or cooldown that would let the queue drift past a
 * blocked outfit: that is exactly how the redo fell behind to outfit
 * 58 with 39 accumulated failures.
 */
/** A pending generation older than this is treated as timed out. */
const ANIMATION_PENDING_TIMEOUT_MS = 45 * 60 * 1000;
/** Official quota: micro-animation dispatches per Asia/Taipei day. */
const ANIMATION_DAILY_DISPATCH_LIMIT = 2;

/** Asia/Taipei calendar date (YYYY-MM-DD) for the daily quota. */
function taipeiDateKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/**
 * True when a recorded failure is the video quota itself. Retrying a
 * quota failure the same day only burns the day's dispatch budget and
 * piles up failure counts, so it waits for the next Taipei day; a
 * clearly non-quota failure (e.g. the task could not start) may retry
 * the same day within the cap.
 */
function isQuotaError(error: string | null | undefined): boolean {
  if (!error) return false;
  return /video_daily_budget_exhausted|video[^.]*limit|budget[^.]*exhaust|quota|rate.?limit|\b429\b/i.test(
    error,
  );
}

/** Bundled stills the animation task can animate directly (image-to-video). */
const BUNDLED_SOURCE_IMAGES: Record<number, string> = {
  1: "~/workspace/ts-spaces/mina-de-fang-jian/client/src/assets/outfit-01-tech.webp",
  2: "~/workspace/ts-spaces/mina-de-fang-jian/client/src/assets/outfit-03-maid.webp",
  3: "~/workspace/ts-spaces/mina-de-fang-jian/client/src/assets/outfit-03-retro-polka.webp",
  30: "~/workspace/ts-spaces/mina-de-fang-jian/client/src/assets/outfit-30-hawaiian.webp",
  50: "~/workspace/ts-spaces/mina-de-fang-jian/client/src/assets/mina-room.webp",
};

const roomResponse = z.object({
  timeOfDay,
  hearts: z.number(),
  visits: z.number(),
  /** Currently worn outfit id. */
  outfitId: z.number(),
  /** Outfit ids already worn this cycle (rotation avoids repeats). */
  seenOutfitIds: z.array(z.number()),
  /** Generated outfit images ready to render: outfit id -> blob URL. */
  outfitImages: z.array(z.object({ id: z.number(), url: z.string() })),
  /** Bundled + generated outfit images available. */
  readyOutfitCount: z.number(),
  /** Ready micro-animation videos: outfit id -> blob URL + motion label. */
  outfitAnimations: z.array(
    z.object({ id: z.number(), url: z.string(), motionLabel: z.string() }),
  ),
  /** Outfits whose real micro-animation video is ready (of 100). */
  readyAnimationCount: z.number(),
  /** Outfit whose animation is currently being generated, if any. */
  animationPendingId: z.number().nullable(),
  /** Next outfit in line for animation generation, if any remain. */
  nextAnimationId: z.number().nullable(),
  /** Outfits whose last animation attempt failed (still image kept). */
  animationFailedCount: z.number(),
  /** Outfit whose ready animation is queued for replacement, if any. */
  animationRedoId: z.number().nullable(),
  /** True while that replacement MP4 is actually being generated. */
  animationRedoPending: z.boolean(),
  /** Micro-animation dispatches already used today (Asia/Taipei). */
  animationDispatchToday: z.number(),
  /** Daily dispatch cap from the official video quota. */
  animationDispatchLimit: z.number(),
  /** Last recorded failure of the priority outfit, if it failed. */
  animationPriorityLastError: z.string().nullable(),
  notes: z.array(
    z.object({
      id: z.number(),
      text: z.string(),
      reply: z.string(),
      createdAt: z.string(),
    }),
  ),
});

type RoomState = typeof schema.roomState.$inferSelect;

async function ensureState(ctx: Ctx): Promise<RoomState> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.roomState)
    .where(eq(schema.roomState.id, 1));
  const existing = rows[0];
  if (existing) return existing;
  const taipeiHour = Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "Asia/Taipei",
    }).format(new Date()),
  );
  const initialTime =
    taipeiHour >= 6 && taipeiHour < 17
      ? "day"
      : taipeiHour >= 17 && taipeiHour < 19
        ? "sunset"
        : "night";
  const [created] = await db
    .insert(schema.roomState)
    .values({ id: 1, timeOfDay: initialTime, hearts: 0, visits: 0 })
    .returning();
  if (!created) throw new Error("房間初始化失敗");
  return created;
}

function parseHistory(raw: string): number[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is number =>
        typeof v === "number" && OUTFITS.some((o) => o.id === v),
    );
  } catch {
    return [];
  }
}

/**
 * Next outfit in the rotation: the first catalog outfit not worn yet this
 * cycle. The catalog order already alternates styles, and a full cycle
 * covers the whole wardrobe before anything repeats.
 */
function nextOutfit(state: RoomState): { id: number; history: number[] } {
  const history = parseHistory(state.outfitHistory);
  const candidate = OUTFITS.find(
    (o) => o.id !== state.currentOutfit && !history.includes(o.id),
  );
  if (candidate) {
    return { id: candidate.id, history: [...history, candidate.id] };
  }
  // Cycle complete: start over from the top, never repeating the current one.
  const first = OUTFITS.find((o) => o.id !== state.currentOutfit) ?? OUTFITS[0]!;
  return { id: first.id, history: [first.id] };
}

type AnimationRow = typeof schema.outfitAnimations.$inferSelect;

/**
 * Lowest outfit id still needing an animation, strictly in order.
 * Failed and timed-out outfits stay at the head of the queue and are
 * retried in place (subject to the daily dispatch cap); the queue
 * never skips ahead to a later outfit, so no number is left behind
 * accumulating failures while newer outfits are attempted.
 */
function nextAnimationCandidate(rows: AnimationRow[]): number | null {
  const byId = new Map(rows.map((r) => [r.outfitId, r]));
  for (const outfit of OUTFITS) {
    const row = byId.get(outfit.id);
    if (row?.status === "ready" && row.blobKey) continue;
    return outfit.id;
  }
  return null;
}

/**
 * Outfit whose already-ready animation must be replaced (user found it
 * unnatural), if any. A redo is the highest priority and blocks the
 * whole queue: until its replacement MP4 saves successfully,
 * advanceWardrobe only ever handles this outfit (waiting out any
 * generation already in flight and the daily dispatch cap), never
 * dispatching other outfits. No attempt cap or cooldown may demote
 * it — that is how outfit 20's redo was bypassed. The old MP4 stays
 * live (status/blobKey untouched) until a replacement saves.
 */
function redoAnimationRow(rows: AnimationRow[]): AnimationRow | null {
  return (
    [...rows]
      .sort((a, b) => a.outfitId - b.outfitId)
      .find((r) => r.redoStatus !== null) ?? null
  );
}

async function loadRoom(ctx: Ctx): Promise<z.infer<typeof roomResponse>> {
  const db = ctx.db<typeof schema>();
  const state = await ensureState(ctx);
  const noteRows = await db
    .select()
    .from(schema.notes)
    .orderBy(desc(schema.notes.id))
    .limit(50);
  const imageRows = await db.select().from(schema.outfitImages);
  // Bundled outfits ship with the client; a stale generated row for one
  // (e.g. outfit 30 before its adjusted still was bundled) must not
  // double-count or shadow the bundled image.
  const ready = imageRows.filter(
    (r) =>
      r.status === "ready" &&
      r.blobKey &&
      !BUNDLED_OUTFIT_IDS.includes(r.outfitId),
  );
  const outfitImages = await Promise.all(
    ready.map(async (r) => ({
      id: r.outfitId,
      url: await ctx.blobs.getUrl(r.blobKey!),
    })),
  );
  const animationRows = await db.select().from(schema.outfitAnimations);
  const readyAnimations = animationRows.filter(
    (r) => r.status === "ready" && r.blobKey,
  );
  const outfitAnimations = await Promise.all(
    readyAnimations.map(async (r) => ({
      id: r.outfitId,
      url: await ctx.blobs.getUrl(r.blobKey!),
      motionLabel: r.motionLabel || outfitMotion(outfitById(r.outfitId)).label,
    })),
  );
  const now = Date.now();
  const pending = animationRows.find(
    (r) =>
      r.status === "pending" &&
      now - r.updatedAt.getTime() < ANIMATION_PENDING_TIMEOUT_MS,
  );
  const redoPending = animationRows.find(
    (r) =>
      r.redoStatus === "pending" &&
      now - (r.redoUpdatedAt?.getTime() ?? 0) <
        ANIMATION_PENDING_TIMEOUT_MS,
  );
  const redoRow = redoAnimationRow(animationRows);
  const nextId = redoRow
    ? redoRow.outfitId
    : nextAnimationCandidate(animationRows);
  const nextRow =
    nextId === null
      ? undefined
      : animationRows.find((r) => r.outfitId === nextId);
  const dispatchToday = await db
    .select()
    .from(schema.animationDispatches)
    .where(eq(schema.animationDispatches.taipeiDate, taipeiDateKey(new Date())));
  return {
    timeOfDay: state.timeOfDay,
    hearts: state.hearts,
    visits: state.visits,
    outfitId: state.currentOutfit || 1,
    seenOutfitIds: parseHistory(state.outfitHistory),
    outfitImages,
    readyOutfitCount: BUNDLED_OUTFIT_IDS.length + outfitImages.length,
    outfitAnimations,
    readyAnimationCount: outfitAnimations.length,
    animationPendingId: pending
      ? pending.outfitId
      : redoPending
        ? redoPending.outfitId
        : null,
    // A queued replacement is the priority outfit until it succeeds;
    // only then does the strict lowest-number-first queue resume.
    nextAnimationId: nextId,
    animationFailedCount: animationRows.filter((r) => r.status === "failed")
      .length,
    animationRedoId: redoRow ? redoRow.outfitId : null,
    animationRedoPending: !!redoPending,
    animationDispatchToday: dispatchToday.length,
    animationDispatchLimit: ANIMATION_DAILY_DISPATCH_LIMIT,
    animationPriorityLastError: redoRow
      ? redoRow.redoLastError
      : (nextRow?.lastError ?? null),
    notes: noteRows.map((n) => ({
      id: n.id,
      text: n.text,
      reply: n.reply,
      createdAt: n.createdAt.toISOString(),
    })),
  };
}

async function patchState(
  ctx: Ctx,
  patch: Partial<typeof schema.roomState.$inferInsert>,
) {
  const db = ctx.db<typeof schema>();
  await ensureState(ctx);
  await db
    .update(schema.roomState)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(schema.roomState.id, 1));
  ctx.invalidateQueries();
}

/**
 * Generate (once) and cache the image for an outfit. Returns the blob URL,
 * or null when generation failed (attempt recorded so pregeneration can
 * move on and retry later).
 */
async function generateOutfitImage(
  ctx: Ctx,
  outfitId: number,
): Promise<{ url: string | null; error: string | null }> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.outfitImages)
    .where(eq(schema.outfitImages.outfitId, outfitId));
  const existing = rows[0];
  if (existing?.status === "ready" && existing.blobKey) {
    return { url: await ctx.blobs.getUrl(existing.blobKey), error: null };
  }
  const attempts = (existing?.attempts ?? 0) + 1;
  try {
    const outfit = outfitById(outfitId);
    let media;
    try {
      media = await ctx.tool.generate_media(outfitPrompt(outfit), {
        orientation: "portrait",
        key: `outfit-${outfitId}`,
      });
    } catch {
      // One retry with softened wording so a single sensitive phrase
      // cannot leave an outfit permanently without an image.
      media = await ctx.tool.generate_media(outfitPromptSoft(outfit), {
        orientation: "portrait",
        key: `outfit-${outfitId}`,
      });
    }
    const values = {
      outfitId,
      blobKey: media.blobKey,
      status: "ready" as const,
      attempts,
      updatedAt: new Date(),
    };
    if (existing) {
      await db
        .update(schema.outfitImages)
        .set(values)
        .where(eq(schema.outfitImages.outfitId, outfitId));
    } else {
      await db.insert(schema.outfitImages).values(values);
    }
    ctx.invalidateQueries();
    return { url: media.url, error: null };
  } catch (e) {
    const values = {
      outfitId,
      blobKey: existing?.blobKey ?? null,
      status: "failed" as const,
      attempts,
      updatedAt: new Date(),
    };
    if (existing) {
      await db
        .update(schema.outfitImages)
        .set(values)
        .where(eq(schema.outfitImages.outfitId, outfitId));
    } else {
      await db.insert(schema.outfitImages).values(values);
    }
    return {
      url: null,
      error: e instanceof Error ? e.message : String(e),
    };
  }
}

const REPLIES: { keys: string[]; lines: string[] }[] = [
  {
    keys: ["累", "加班", "辛苦", "忙"],
    lines: [
      "主人辛苦了，過來沙發坐，靠著我，我幫你揉揉肩。今晚別想工作了，想我就好。",
      "這麼累還來看我……我去倒杯冰的給你，你先躺一下，我陪你。",
    ],
  },
  {
    keys: ["想你", "想妳", " miss"],
    lines: [
      "我也想主人，想了一整天。你不在的時候，我都穿得清清涼涼在沙發上等你，想你想到心跳加速。",
      "哼，現在才說想我。過來，抱一下就原諒你。",
    ],
  },
  {
    keys: ["漂亮", "性感", "好看", "可愛", "清涼", "穿"],
    lines: [
      "真的嗎？這套是特地穿給主人看的，衣櫃裡還有 99 套，每天換一套給你看，看的時候要靠過來喔。",
      "主人眼睛都看直了，嘻嘻。好看的話靠過來一點，貼近模式按下去，看得更清楚。",
    ],
  },
  {
    keys: ["晚安", "睡", "睏"],
    lines: [
      "晚安主人，我把檯燈調暗了，床邊的位置留給你。夢裡也要來我房間喔，不許遲到。",
      "要睡了嗎？那我小聲一點……晚安，明天見。",
    ],
  },
  {
    keys: ["早安", "早上"],
    lines: [
      "早安主人！我剛換好今天的穿搭，頭髮都還沒綁好就被你看到了啦。",
      "早安～今天也要加油，我在房間等你回來。",
    ],
  },
  {
    keys: ["吃", "餓", "宵夜", "晚餐"],
    lines: [
      "餓了嗎？我房間有餅乾跟冰飲料，過來一起吃，坐我旁邊。",
      "主人想吃什麼？我陪你吃宵夜，熱量我們一人一半。",
    ],
  },
  {
    keys: ["遊戲", "打電動", "game", "玩"],
    lines: [
      "來啊，手把給你一支，輸的人要答應對方一個要求喔。",
      "我剛打到關鍵關卡，主人坐過來幫我看，我緊張的時候會抓你的手。",
    ],
  },
  {
    keys: ["愛", "喜歡你", "喜歡妳"],
    lines: [
      "我也最喜歡主人了。這句話我只對你說，記好了喔。",
      "突然告白犯規啦……但我很開心，再說一次給我聽。",
    ],
  },
  {
    keys: ["熱", "夏天"],
    lines: [
      "對啊好熱，所以我才穿這麼清涼。主人要不要也把外套脫了，坐近一點吹電扇？",
      "熱的話我開冷氣，你靠過來一點，這邊比較涼。",
    ],
  },
];

const FALLBACK = [
  "主人說的我都記在書架上的筆記本裡了。還有呢？多跟我聊一點嘛。",
  "嗯嗯，我在聽。坐沙發上慢慢說，我今天這套陪你聊一整晚都行。",
  "收到！主人的一字一句我都收好了。想聽歌嗎？我幫你開。",
  "嘻嘻，主人來我房間留言，我開心得心跳都快了。再多寫一點嘛，我想聽你說更多。",
];

function minaReply(text: string): string {
  const lower = text.toLowerCase();
  for (const group of REPLIES) {
    if (group.keys.some((k) => lower.includes(k.toLowerCase()))) {
      const idx = Math.abs(hash(text)) % group.lines.length;
      return group.lines[idx] ?? group.lines[0] ?? FALLBACK[0]!;
    }
  }
  const idx = Math.abs(hash(text)) % FALLBACK.length;
  return FALLBACK[idx] ?? FALLBACK[0]!;
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

/** Generate up to count missing still images, lowest outfit number first. */
async function pregenerateStatic(
  ctx: Ctx,
  count: number,
): Promise<number[]> {
  const db = ctx.db<typeof schema>();
  const generated: number[] = [];
  for (let i = 0; i < count; i++) {
    const rows = await db.select().from(schema.outfitImages);
    const readyIds = new Set(
      rows.filter((r) => r.status === "ready").map((r) => r.outfitId),
    );
    const attempts = new Map(rows.map((r) => [r.outfitId, r.attempts]));
    const lastTry = new Map(
      rows.map((r) => [r.outfitId, r.updatedAt.getTime()]),
    );
    // A failed outfit retries up to 5 times, then once more after
    // 6 hours so a prompt fix can heal it without manual resets.
    const staleBefore = Date.now() - 6 * 60 * 60 * 1000;
    const target = OUTFITS.filter(
      (o) =>
        !BUNDLED_OUTFIT_IDS.includes(o.id) &&
        !readyIds.has(o.id) &&
        ((attempts.get(o.id) ?? 0) < 5 ||
          (lastTry.get(o.id) ?? 0) < staleBefore),
    ).sort((a, b) => a.id - b.id)[0];
    if (!target) break;
    const { url } = await generateOutfitImage(ctx, target.id);
    if (url) generated.push(target.id);
  }
  return generated;
}

async function upsertAnimation(
  ctx: Ctx,
  outfitId: number,
  values: Partial<typeof schema.outfitAnimations.$inferInsert>,
) {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.outfitAnimations)
    .where(eq(schema.outfitAnimations.outfitId, outfitId));
  const existing = rows[0];
  const motionLabel = outfitMotion(outfitById(outfitId)).label;
  if (existing) {
    await db
      .update(schema.outfitAnimations)
      .set({ motionLabel, ...values, updatedAt: new Date() })
      .where(eq(schema.outfitAnimations.outfitId, outfitId));
  } else {
    await db.insert(schema.outfitAnimations).values({
      outfitId,
      motionLabel,
      ...values,
      updatedAt: new Date(),
    });
  }
  ctx.invalidateQueries();
}

/**
 * Hand one outfit's micro-animation to a background agent task: it
 * generates exactly one short MP4 of Mina performing that outfit's
 * small-action combo — with the room's TV switched on and playing its
 * rotating generic program whenever a TV is visible — then saves it back
 * through saveOutfitAnimation (or records the failure). The still image
 * stays in place until a real MP4 exists. Animations already finished
 * are never regenerated for a prompt change.
 */
async function spawnAnimationTask(
  ctx: Ctx,
  outfitId: number,
  attempt: number,
  redo = false,
): Promise<{ ok: boolean; error: string | null }> {
  const outfit = outfitById(outfitId);
  const motion = outfitMotion(outfit);
  const tv = outfitTvProgram(outfit);
  const bundledSource = BUNDLED_SOURCE_IMAGES[outfitId];
  // Every animation is based on that outfit's own still image
  // (image-to-video), never a text-only regeneration. Generated stills
  // live in blob storage under key `outfit-<id>`; the object file path
  // is derived from the key hash. If the source file cannot be found,
  // the task records a failure and the still stays — no fallback.
  let sourceInstructions: string;
  if (bundledSource) {
    sourceInstructions = `Use media.generate_video with two prompt entries in this order: first an image entry with value "${bundledSource}" (this outfit's still image to animate), then a text entry with exactly this text:`;
  } else {
    const key = `outfit-${outfitId}`;
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(key),
    );
    const hash = [...new Uint8Array(digest)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const objectPath = `~/workspace/ts-spaces/mina-de-fang-jian/blobs/objects/${hash.slice(0, 2)}/${hash}`;
    sourceInstructions = [
      `First obtain this outfit's still image file: it is stored at "${objectPath}". Copy it to "~/workspace/ts-spaces/mina-de-fang-jian/animation-work/outfit-${outfitId}-source.webp" (create the animation-work directory if needed) and verify the copy is a real image file. If the source file does not exist or is not an image, do NOT generate a text-only video: call the recordAnimationFailure action with a short error summary instead, and stop.`,
      `Then use media.generate_video with two prompt entries in this order: first an image entry with value "~/workspace/ts-spaces/mina-de-fang-jian/animation-work/outfit-${outfitId}-source.webp" (this outfit's still image to animate), then a text entry with exactly this text:`,
    ].join("\n\n");
  }
  const message = [
    `Generate the micro-animation MP4 for outfit ${outfitId} ("${outfit.name}", ${outfit.style}) in Mina's room (web artifact slug: mina-de-fang-jian). This is one run of a recurring scheduled generation: generate exactly ONE MP4 video in this run, no more, and no APNG, animated WebP or whole-frame drift substitute.`,
    ...(redo
      ? [
          `This is a REPLACEMENT for outfit ${outfitId}'s existing animation, which the user found unnatural and asked to swap out. The outfit, still image and number stay exactly the same — only the motion changes. Keep the new motion especially small, natural and stable (${motion.label}): she only nods gently, blinks and smiles, and both hands stay exactly where they are in the source image — for outfit 20, both hands remain holding the game controller without moving, fingers unchanged. No finger-heart or other intricate hand gesture, no hand morphing, no extra or fused fingers, no facial distortion, no whole-frame shaking. The old MP4 stays in place until your new file is saved successfully, so if anything fails, record the failure instead of saving a questionable file.`,
        ]
      : []),
    `The designed small-action combo for this outfit is: ${motion.label}. The animation must be based on this outfit's own still image: Mina performs the small action while her outfit, pose base and the room stay as in the source image.`,
    `The TV program assigned to this outfit is: ${tv.label}. If a television is visible in the source image, its screen must be switched on and visibly playing that generic content for the whole clip, including the final held frame — never black, off, or a frozen poster — with a natural screen glow around it, while Mina stays the focal point. If no TV is visible or it is fully hidden, do not add one or distort the room. The exact prompt below already states all of this; pass it unchanged.`,
    sourceInstructions,
    `"""${outfitVideoPrompt(outfit)}"""`,
    `Set output_dir to "workspace/ts-spaces/mina-de-fang-jian/animation-work" and name to "outfit-${outfitId}-anim${redo ? "-redo" : ""}".`,
    `When the video file exists, save it into the artifact by calling the saveOutfitAnimation action (artifact.invoke_action, slug "mina-de-fang-jian") with args {"outfitId": ${outfitId}, "video": {"$file": "<absolute path of the generated video file>"}}.`,
    `If video generation fails, the file is missing, or the save action returns ok=false, instead call the recordAnimationFailure action with args {"outfitId": ${outfitId}, "error": "<short summary of what failed>"} so the failure is recorded and the still image stays in place.`,
    `Do not edit any source code, do not generate any other video or image, and do not send the user a chat message about this run.`,
  ].join("\n\n");
  const result = await ctx.agent.spawnTask(message, {
    expectsAction: "saveOutfitAnimation",
    // The minute bucket keeps concurrent ticks deduplicated without
    // colliding with an earlier attempt number reused after a reset
    // (outfit 20's redo attempts were reset to 0 on 2026-12-18).
    dedupeKey: `${redo ? `mina-anim-${outfitId}-redo` : `mina-anim-${outfitId}`}-${attempt}-${Math.floor(Date.now() / 60_000)}`,
  });
  return result.ok
    ? { ok: true, error: null }
    : { ok: false, error: result.error };
}

/**
 * Decode and validate an uploaded micro-animation. MP4 only (user rule,
 * 2026-12-16): every outfit's micro-animation is an MP4 made by
 * image-to-video from its own still — no APNG, animated WebP, WebM or
 * whole-frame drift substitutes are accepted.
 */
function decodeVideoFile(raw: unknown): {
  bytes: Uint8Array;
  ext: string;
  contentType: string;
} | null {
  let base64: string | null = null;
  if (typeof raw === "string") {
    base64 = raw;
  } else if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (typeof obj.dataBase64 === "string") base64 = obj.dataBase64;
    else if (typeof obj.base64 === "string") base64 = obj.base64;
  }
  if (!base64) return null;
  const cleaned = base64.replace(/^data:[^;]+;base64,/, "").replace(/\s/g, "");
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(Buffer.from(cleaned, "base64"));
  } catch {
    return null;
  }
  if (bytes.length < 10_000 || bytes.length > 50 * 1024 * 1024) return null;
  const boxType = String.fromCharCode(
    bytes[4] ?? 0,
    bytes[5] ?? 0,
    bytes[6] ?? 0,
    bytes[7] ?? 0,
  );
  if (boxType === "ftyp") {
    return { bytes, ext: "mp4", contentType: "video/mp4" };
  }
  return null;
}

export const Actions = {
  getRoom: defineAction({
    description:
      "Reads Mina's room state: time of day, hearts, visits, current outfit, wardrobe progress, and the note wall.",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx) {
      return loadRoom(ctx);
    },
  }),

  recordVisit: defineAction({
    description:
      "Records one visit to Mina's room, rotates her to the next outfit she has not worn this cycle, and returns the updated room state.",
    request: z.object({}),
    response: roomResponse,
    async handler(ctx) {
      const state = await ensureState(ctx);
      const next = nextOutfit(state);
      await patchState(ctx, {
        visits: state.visits + 1,
        currentOutfit: next.id,
        outfitHistory: JSON.stringify(next.history),
      });
      return loadRoom(ctx);
    },
  }),

  changeOutfit: defineAction({
    description:
      "Changes Mina's outfit: to a specific outfit id from the wardrobe, or to the next unworn outfit when no id is given.",
    request: z.object({
      outfitId: z.number().int().min(1).max(OUTFITS.length).optional(),
    }),
    response: roomResponse,
    async handler(ctx, args) {
      const state = await ensureState(ctx);
      if (args.outfitId) {
        const history = parseHistory(state.outfitHistory).filter(
          (id) => id !== args.outfitId,
        );
        await patchState(ctx, {
          currentOutfit: args.outfitId,
          outfitHistory: JSON.stringify([...history, args.outfitId]),
        });
      } else {
        const next = nextOutfit(state);
        await patchState(ctx, {
          currentOutfit: next.id,
          outfitHistory: JSON.stringify(next.history),
        });
      }
      return loadRoom(ctx);
    },
  }),

  ensureOutfitImage: defineAction({
    description:
      "Generates and permanently caches the image for one wardrobe outfit if it does not exist yet, returning its URL.",
    request: z.object({ outfitId: z.number().int().min(1).max(OUTFITS.length) }),
    response: z.object({
      ok: z.boolean(),
      outfitId: z.number(),
      url: z.string().nullable(),
      error: z.string().nullable(),
    }),
    async handler(ctx, args) {
      if (BUNDLED_OUTFIT_IDS.includes(args.outfitId)) {
        return { ok: true, outfitId: args.outfitId, url: null, error: null };
      }
      const { url, error } = await generateOutfitImage(ctx, args.outfitId);
      return { ok: url !== null, outfitId: args.outfitId, url, error };
    },
  }),

  pregenerateOutfits: defineAction({
    description:
      "Generates the next missing wardrobe outfit images (up to count) so every outfit is ready; safe to run repeatedly, it only fills gaps.",
    request: z.object({
      count: z.number().int().min(1).max(50).default(2),
    }),
    response: z.object({
      generated: z.array(z.number()),
      readyOutfitCount: z.number(),
      remaining: z.number(),
    }),
    async handler(ctx, args) {
      const generated = await pregenerateStatic(ctx, args.count);
      const room = await loadRoom(ctx);
      return {
        generated,
        readyOutfitCount: room.readyOutfitCount,
        remaining: OUTFITS.length - room.readyOutfitCount,
      };
    },
  }),

  advanceWardrobe: defineAction({
    description:
      "Scheduled wardrobe progress: first completes all 100 still outfit images, then generates real per-outfit micro-animation MP4s one at a time (image-to-video from each outfit's own still, with the room's TV switched on and playing a rotating generic program whenever a TV is visible). A queued replacement of an unnatural animation (outfit 20) is the highest priority and blocks every other outfit until its new MP4 saves successfully; its old MP4 stays live until then. After that the queue is strict lowest-number-first, so previously failed outfits are retried in order and none is skipped. At most 2 dispatches per Asia/Taipei day (official video quota); once the cap is reached, or the priority outfit failed today with a quota error, the tick dispatches nothing and records the reason instead of accumulating failures. A dispatch that timed out without reporting is re-dispatched to the same priority outfit at the next check the same day, within the cap.",
    request: z.object({
      count: z.number().int().min(1).max(50).default(4),
      dryRun: z.boolean().default(false),
    }),
    response: z.object({
      phase: z.enum(["static", "animation", "waiting", "done"]),
      staticReady: z.number(),
      animationReady: z.number(),
      targetOutfitId: z.number().nullable(),
      spawned: z.boolean(),
      todayDispatchCount: z.number(),
      dailyDispatchLimit: z.number(),
      message: z.string(),
    }),
    async handler(ctx, args) {
      const room = await loadRoom(ctx);
      const staticReady = room.readyOutfitCount;
      const animationReady = room.readyAnimationCount;
      const todayDispatchCount = room.animationDispatchToday;
      const dailyDispatchLimit = ANIMATION_DAILY_DISPATCH_LIMIT;
      const quota = { todayDispatchCount, dailyDispatchLimit };

      // Phase 1 (user's chosen order): all 100 stills first.
      if (staticReady < OUTFITS.length) {
        if (!args.dryRun) await pregenerateStatic(ctx, args.count);
        const after = args.dryRun ? room : await loadRoom(ctx);
        return {
          phase: "static" as const,
          staticReady: after.readyOutfitCount,
          animationReady,
          targetOutfitId: null,
          spawned: false,
          ...quota,
          message: `靜態圖補齊中 ${after.readyOutfitCount}/${OUTFITS.length}，補齊後從第 1 套開始做微動版。`,
        };
      }

      // Phase 2: one real micro-animation video at a time. Priority is
      // a queued replacement first (outfit 20), then strictly the
      // lowest-numbered unfinished outfit — failed outfits keep their
      // place in line and are never skipped over.
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.outfitAnimations);
      const now = Date.now();
      const todayKey = taipeiDateKey(new Date(now));
      const redoRow = redoAnimationRow(rows);
      const priorityId = redoRow
        ? redoRow.outfitId
        : nextAnimationCandidate(rows);
      if (priorityId === null) {
        return {
          phase: "done" as const,
          staticReady,
          animationReady,
          targetOutfitId: null,
          spawned: false,
          ...quota,
          message: `${OUTFITS.length} 套微動版全部完成。`,
        };
      }
      const isRedo = redoRow !== null;
      const label = outfitMotion(outfitById(priorityId)).label;
      const priorityNote = isRedo
        ? `優先重做第 ${priorityId} 套微動版（${label}），成功前其他套裝暫停派發，新版成功才取代舊版`
        : `下一套預定第 ${priorityId} 套（${label}）`;

      // Never run two generations at once. A generation already in
      // flight (possibly dispatched before the redo was queued) is
      // waited out; nothing new is dispatched meanwhile.
      const pending = rows.find(
        (r) =>
          r.status === "pending" &&
          now - r.updatedAt.getTime() < ANIMATION_PENDING_TIMEOUT_MS,
      );
      const redoPending = rows.find(
        (r) =>
          r.redoStatus === "pending" &&
          now - (r.redoUpdatedAt?.getTime() ?? 0) <
            ANIMATION_PENDING_TIMEOUT_MS,
      );
      if (pending || redoPending) {
        const active = pending ?? redoPending!;
        return {
          phase: "waiting" as const,
          staticReady,
          animationReady,
          targetOutfitId: active.outfitId,
          spawned: false,
          ...quota,
          message:
            active.outfitId === priorityId
              ? `第 ${active.outfitId} 套微動版${isRedo ? "重做" : ""}生成中（${label}）${isRedo ? "，新版完成前先保留舊版" : ""}。今日微動生成 ${todayDispatchCount}/${dailyDispatchLimit}。`
              : `第 ${active.outfitId} 套微動版生成中，完成後${priorityNote}；期間不派發其他套裝。今日微動生成 ${todayDispatchCount}/${dailyDispatchLimit}。`,
        };
      }

      // Official quota: at most 2 dispatches per Asia/Taipei day.
      // Past the cap the tick dispatches nothing — no failure counts
      // accumulate — and the reason is recorded in the run message.
      if (todayDispatchCount >= dailyDispatchLimit) {
        return {
          phase: "waiting" as const,
          staticReady,
          animationReady,
          targetOutfitId: priorityId,
          spawned: false,
          ...quota,
          message: `今日微動生成已用 ${todayDispatchCount}/${dailyDispatchLimit}（Asia/Taipei），達到一天 ${dailyDispatchLimit} 套上限，今天不再派發、不累積失敗次數；${priorityNote}，明天再繼續。`,
        };
      }

      // A quota failure today is not retried today: retrying would
      // burn the day's remaining dispatch budget, and moving on to
      // later outfits is how failures piled up. The priority outfit
      // keeps its place and goes first tomorrow. A clearly non-quota
      // failure may still retry today within the cap. A generation
      // that timed out without reporting (stale pending, past the
      // 45-minute threshold above) is different (user rule,
      // 2026-12-19): with checks twice a day, waiting until tomorrow
      // would idle today's second dispatch slot, so the next check
      // re-dispatches the same priority outfit today, still bounded
      // by the daily cap checked above.
      const targetRow = rows.find((r) => r.outfitId === priorityId);
      const targetStatus = isRedo
        ? redoRow.redoStatus
        : (targetRow?.status ?? null);
      const targetError = isRedo
        ? redoRow.redoLastError
        : (targetRow?.lastError ?? null);
      const targetAttemptedAt = isRedo
        ? redoRow.redoUpdatedAt
        : (targetRow?.updatedAt ?? null);
      const attemptedToday =
        targetAttemptedAt !== null &&
        taipeiDateKey(targetAttemptedAt) === todayKey;
      if (attemptedToday && targetStatus === "failed" && isQuotaError(targetError)) {
        return {
          phase: "waiting" as const,
          staticReady,
          animationReady,
          targetOutfitId: priorityId,
          spawned: false,
          ...quota,
          message: `第 ${priorityId} 套今天已因影片額度失敗（${targetError}），今天不再重試、不改派其他套裝，避免燒掉額度與累積失敗；${priorityNote}，明天第一支就派它。今日微動生成 ${todayDispatchCount}/${dailyDispatchLimit}。`,
        };
      }
      // Stale pending (timed out without reporting, whether dispatched
      // today or earlier) falls through to a same-day re-dispatch of
      // the priority outfit within the daily cap; the fresh-pending
      // check above already waited out anything still within the
      // timeout window.
      const timedOutUnreported = targetStatus === "pending";

      if (args.dryRun) {
        return {
          phase: "animation" as const,
          staticReady,
          animationReady,
          targetOutfitId: priorityId,
          spawned: false,
          ...quota,
          message: `${priorityNote}，已到生成時間${timedOutUnreported ? "（上一次派發逾時未回報，這次重派）" : ""}。今日微動生成 ${todayDispatchCount}/${dailyDispatchLimit}。`,
        };
      }

      // Count the dispatch against today's quota before spawning, so
      // success, failure and silence all consume exactly one slot.
      await db.insert(schema.animationDispatches).values({
        outfitId: priorityId,
        isRedo: isRedo ? 1 : 0,
        taipeiDate: todayKey,
        dispatchedAt: new Date(now),
      });
      const usedAfter = todayDispatchCount + 1;

      if (isRedo) {
        const attempt = redoRow.redoAttempts + 1;
        await upsertAnimation(ctx, priorityId, {
          // Preserve the old file and its label until replacement.
          motionLabel: redoRow.motionLabel || label,
          redoStatus: "pending",
          redoAttempts: attempt,
          redoLastError:
            redoRow.redoStatus === "pending"
              ? "上一次重做逾時未回報，自動重試，舊版保留。"
              : null,
          redoUpdatedAt: new Date(),
        });
        const spawned = await spawnAnimationTask(ctx, priorityId, attempt, true);
        if (!spawned.ok) {
          await upsertAnimation(ctx, priorityId, {
            motionLabel: redoRow.motionLabel || label,
            redoStatus: "failed",
            redoAttempts: attempt,
            redoLastError:
              `無法啟動重做任務：${spawned.error ?? "未知錯誤"}`.slice(0, 500),
            redoUpdatedAt: new Date(),
          });
          return {
            phase: "waiting" as const,
            staticReady,
            animationReady,
            targetOutfitId: priorityId,
            spawned: false,
            todayDispatchCount: usedAfter,
            dailyDispatchLimit,
            message: `第 ${priorityId} 套微動版重做啟動失敗，已記錄並保留舊版，其他套裝繼續暫停；今日微動生成 ${usedAfter}/${dailyDispatchLimit}。`,
          };
        }
        return {
          phase: "animation" as const,
          staticReady,
          animationReady,
          targetOutfitId: priorityId,
          spawned: true,
          todayDispatchCount: usedAfter,
          dailyDispatchLimit,
          message: `${priorityNote}${timedOutUnreported ? "（上一次派發逾時未回報，這次重派）" : ""}，目前完成 ${animationReady}/${OUTFITS.length}。今日微動生成 ${usedAfter}/${dailyDispatchLimit}。`,
        };
      }

      // A stale pending row for the target timed out without
      // reporting; count it as a failed attempt before retrying in
      // place (same day when the daily cap still has a slot).
      const attempt = (targetRow?.attempts ?? 0) + 1;
      await upsertAnimation(ctx, priorityId, {
        status: "pending",
        attempts: attempt,
        lastError:
          targetRow?.status === "pending"
            ? "上一次生成逾時未回報，自動重試。"
            : null,
      });
      const spawned = await spawnAnimationTask(ctx, priorityId, attempt);
      if (!spawned.ok) {
        await upsertAnimation(ctx, priorityId, {
          status: "failed",
          attempts: attempt,
          lastError: `無法啟動生成任務：${spawned.error ?? "未知錯誤"}`.slice(0, 500),
        });
        return {
          phase: "waiting" as const,
          staticReady,
          animationReady,
          targetOutfitId: priorityId,
          spawned: false,
          todayDispatchCount: usedAfter,
          dailyDispatchLimit,
          message: `第 ${priorityId} 套微動版啟動失敗，已記錄並保留靜態圖；今日微動生成 ${usedAfter}/${dailyDispatchLimit}。`,
        };
      }
      return {
        phase: "animation" as const,
        staticReady,
        animationReady,
        targetOutfitId: priorityId,
        spawned: true,
        todayDispatchCount: usedAfter,
        dailyDispatchLimit,
        message: `${timedOutUnreported ? "上一次派發逾時未回報，重派" : "開始生成"}第 ${priorityId} 套微動版（${label}），目前完成 ${animationReady}/${OUTFITS.length}。今日微動生成 ${usedAfter}/${dailyDispatchLimit}。`,
      };
    },
  }),

  saveOutfitAnimation: defineAction({
    description:
      "Saves a generated micro-animation MP4 file for one outfit into blob storage and marks that outfit's animation ready.",
    request: z.object({
      outfitId: z.number().int().min(1).max(OUTFITS.length),
      video: z.union([
        z.object({
          dataBase64: z.string().min(1).max(80_000_000),
          mimeType: z.string().max(100).optional(),
          contentType: z.string().max(100).optional(),
        }),
        z.object({
          base64: z.string().min(1).max(80_000_000),
          mimeType: z.string().max(100).optional(),
          contentType: z.string().max(100).optional(),
        }),
        z.string().min(1).max(80_000_000),
      ]),
    }),
    response: z.object({
      ok: z.boolean(),
      outfitId: z.number(),
      url: z.string().nullable(),
      readyAnimationCount: z.number(),
      error: z.string().nullable(),
    }),
    async handler(ctx, args) {
      const decoded = decodeVideoFile(args.video);
      if (!decoded) {
        const room = await loadRoom(ctx);
        return {
          ok: false,
          outfitId: args.outfitId,
          url: null,
          readyAnimationCount: room.readyAnimationCount,
          error: "影片檔案無法辨識（微動版只接受 MP4，10KB–50MB）。",
        };
      }
      const db = ctx.db<typeof schema>();
      const existingRows = await db
        .select()
        .from(schema.outfitAnimations)
        .where(eq(schema.outfitAnimations.outfitId, args.outfitId));
      const existing = existingRows[0];
      // Replacing a ready animation writes a fresh blob key first and
      // only then points the row at it, so the old MP4 stays live (and
      // uncached clients pick up the new URL) until the swap succeeds.
      const blobKey =
        existing?.status === "ready" && existing.blobKey
          ? `outfit-anim-${args.outfitId}-redo-${Date.now()}.${decoded.ext}`
          : `outfit-anim-${args.outfitId}.${decoded.ext}`;
      await ctx.blobs.put(blobKey, decoded.bytes, {
        contentType: decoded.contentType,
      });
      await upsertAnimation(ctx, args.outfitId, {
        blobKey,
        status: "ready",
        lastError: null,
        redoStatus: null,
        redoAttempts: 0,
        redoLastError: null,
        redoUpdatedAt: null,
      });
      const room = await loadRoom(ctx);
      return {
        ok: true,
        outfitId: args.outfitId,
        url: await ctx.blobs.getUrl(blobKey),
        readyAnimationCount: room.readyAnimationCount,
        error: null,
      };
    },
  }),

  recordAnimationFailure: defineAction({
    description:
      "Records a failed micro-animation generation attempt for one outfit; its still image stays in place and the outfit retries later. For a queued replacement, the old ready MP4 stays live and only the redo is marked failed for retry.",
    request: z.object({
      outfitId: z.number().int().min(1).max(OUTFITS.length),
      error: z.string().trim().min(1).max(500),
    }),
    response: z.object({
      ok: z.boolean(),
      outfitId: z.number(),
      readyAnimationCount: z.number(),
    }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db
        .select()
        .from(schema.outfitAnimations)
        .where(eq(schema.outfitAnimations.outfitId, args.outfitId));
      const existing = rows[0];
      if (existing?.status === "ready" && existing.redoStatus !== null) {
        // A failed replacement never touches the live old MP4: only
        // the redo state is marked failed so it retries later.
        await upsertAnimation(ctx, args.outfitId, {
          motionLabel: existing.motionLabel,
          redoStatus: "failed",
          redoAttempts: Math.max(1, existing.redoAttempts),
          redoLastError: args.error,
          redoUpdatedAt: new Date(),
        });
      } else if (existing?.status !== "ready") {
        // Never downgrade an outfit whose animation already succeeded.
        await upsertAnimation(ctx, args.outfitId, {
          status: "failed",
          attempts: existing?.attempts ?? 1,
          lastError: args.error,
        });
      }
      const room = await loadRoom(ctx);
      return {
        ok: true,
        outfitId: args.outfitId,
        readyAnimationCount: room.readyAnimationCount,
      };
    },
  }),

  setTimeOfDay: defineAction({
    description: "Sets the room's time of day (day, sunset, or night).",
    request: z.object({ timeOfDay }),
    response: roomResponse,
    async handler(ctx, args) {
      await patchState(ctx, { timeOfDay: args.timeOfDay });
      return loadRoom(ctx);
    },
  }),

  tapMina: defineAction({
    description:
      "Adds hearts from interacting with Mina and returns the new heart count.",
    request: z.object({ amount: z.number().int().min(1).max(20).default(1) }),
    response: z.object({ hearts: z.number() }),
    async handler(ctx, args) {
      const state = await ensureState(ctx);
      const hearts = state.hearts + args.amount;
      await patchState(ctx, { hearts });
      return { hearts };
    },
  }),

  addNote: defineAction({
    description:
      "Leaves a note for Mina on her note wall; she writes a reply under it.",
    request: z.object({ text: z.string().trim().min(1).max(300) }),
    response: roomResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db
        .insert(schema.notes)
        .values({ text: args.text, reply: minaReply(args.text) });
      ctx.invalidateQueries();
      return loadRoom(ctx);
    },
  }),

  deleteNote: defineAction({
    description: "Deletes one note from Mina's note wall.",
    request: z.object({ id: z.number().int().positive() }),
    response: roomResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.notes).where(eq(schema.notes.id, args.id));
      ctx.invalidateQueries();
      return loadRoom(ctx);
    },
  }),
} satisfies ActionsModule;
