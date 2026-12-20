import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import {
  BookOpen,
  Check,
  CupSoda,
  Disc3,
  Eye,
  EyeOff,
  Heart,
  Lamp,
  LoaderCircle,
  Moon,
  Music,
  Send,
  Shirt,
  Sparkles,
  Sun,
  Sunset,
  Trash2,
  Waves,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Actions } from "../../server/src/actions";
import { OUTFITS, outfitById, outfitMotion } from "../../server/src/outfits";
import { api } from "./api";
import outfitTech from "./assets/outfit-01-tech.webp";
import outfitMaid from "./assets/outfit-03-maid.webp";
import outfitRetroPolka from "./assets/outfit-03-retro-polka.webp";
import outfitHawaiian from "./assets/outfit-30-hawaiian.webp";
import outfitClassic from "./assets/mina-room.webp";

const FIELDS = actionFields<typeof Actions>();

/** Outfits whose images ship with the client; the rest are generated once
 *  on the server and cached in blobs. */
const BUNDLED_IMAGES: Record<number, string> = {
  1: outfitTech,
  2: outfitMaid,
  3: outfitRetroPolka,
  30: outfitHawaiian,
  50: outfitClassic,
};

const TOTAL_OUTFITS = OUTFITS.length;

type TimeOfDay = "day" | "sunset" | "night";
type Sheet = "wardrobe" | "notes" | null;

const TIME_META: Record<
  TimeOfDay,
  { label: string; line: string; overlay: string }
> = {
  day: {
    label: "白天",
    line: "陽光曬進來了，主人你看，我今天這套夠清涼吧？",
    overlay: "linear-gradient(180deg, rgba(255,244,214,0.10), rgba(255,255,255,0) 45%)",
  },
  sunset: {
    label: "黃昏",
    line: "黃昏的光最溫柔了……主人坐過來，陪我看窗外，順便多看我兩眼。",
    overlay:
      "linear-gradient(180deg, rgba(255,122,61,0.34), rgba(231,84,128,0.22) 55%, rgba(70,30,80,0.30))",
  },
  night: {
    label: "夜晚",
    line: "夜深了，只剩檯燈還亮著，房間只剩我們兩個。主人還不睡，是想在我房間待到什麼時候呀？",
    overlay:
      "linear-gradient(180deg, rgba(18,22,64,0.52), rgba(30,20,70,0.42) 55%, rgba(10,10,40,0.55))",
  },
};

const TIME_ORDER: TimeOfDay[] = ["day", "sunset", "night"];
const TIME_ICON: Record<TimeOfDay, typeof Sun> = {
  day: Sun,
  sunset: Sunset,
  night: Moon,
};

/** Current hour in Taipei, where Mina's room lives. */
function taipeiHour(): number {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "Asia/Taipei",
    }).format(new Date()),
  );
}

/**
 * The room's time of day follows the clock by default: 白天 06–17,
 * 黃昏 17–19, 夜晚 otherwise. One button cycles through the three
 * for a manual look; cycling back to the clock's value resumes auto.
 */
function autoTimeOfDay(): TimeOfDay {
  const hour = taipeiHour();
  if (hour >= 6 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "sunset";
  return "night";
}

const MINA_LINES = [
  "主人你來啦！我等你等到遊戲都打完一關了。快坐，沙發這邊留給你，貼著我坐。",
  "幹嘛一直盯著我看……是今天這套太清涼了嗎？我可是特地穿給主人看的，看夠了要付費喔，用抱抱付。",
  "馬尾綁起來，脖子全露出來了。主人想不想在我耳邊說話？我會臉紅給你看。",
  "手把給你一支，輸的人要答應對方一個要求喔。我先說，我的要求會有點壞。",
  "主人今天累不累？靠過來一點，我幫你揉揉肩，你的手可以放我腰上，准你放。",
  `衣櫃裡有 ${TOTAL_OUTFITS} 套清涼衣服喔，每天進來我都換一套。主人要天天來檢查，檢查要仔細一點。`,
  "再點我一下，我的心跳就更快一點……主人你故意的吧？再點，我就不客氣了喔。",
  "這麼熱的天，穿這樣剛剛好。主人要不要也放鬆一點，把釦子鬆開，陪我清涼一下？",
  "我房間的床很軟喔，不過現在還早，先陪我打電動、聽音樂。晚一點……再說晚一點的事。",
  "主人，主人，主人。叫三次你就會一直留在我房間了，今晚不許走，對吧？",
  "靠這麼近，我身上的香味你都聞到了吧？這是只給主人聞的味道。",
  "主人再看下去，我就要把檯燈調暗了喔。調暗之後，氣氛會變得不一樣，你敢嗎？",
];

const DRINK_LINES = [
  "冰檸檬氣泡水！主人最懂我了，喝一口……啊，透心涼。剩下的我們一人一口，好不好？",
  "謝謝主人，杯子上有水珠，冰冰的。你要不要也喝一口？我餵你。",
];

const LAMP_LINES = [
  "檯燈的光暖暖的，照在皮膚上是不是很好看？主人你說實話。",
  "把燈調暗一點，房間的氣氛就不一樣了……主人有沒有覺得心跳變快？",
];

const BED_LINES = [
  "床是我的秘密基地，枕頭超軟。主人累了就躺一下，我在旁邊陪你，靠著我睡也可以喔。",
  "現在就想上床？還早啦，先陪我玩一會兒嘛。晚一點我幫你把被子鋪好，位置留我旁邊那半邊。",
];

const BOOK_LINES = [
  "書架上有我寫給主人的筆記，還有你留給我的話。寫一張新的給我，我會回你喔。",
  "我最近在看的書都放那邊，主人想借哪一本？我親手拿給你。",
];

const STARS = Array.from({ length: 42 }, (_, i) => ({
  left: (i * 37.7 + 11) % 100,
  top: (i * 23.3 + 4) % 46,
  size: 1.5 + ((i * 7) % 3),
  delay: (i % 9) * 0.35,
}));

type Burst = { id: number; x: number; y: number; size: number; drift: number };

/**
 * One full-screen scene layer. Outfits with a ready micro-animation use
 * a video layer directly — the still image is never shown first, and
 * when the video ends it stays frozen on its last frame instead of
 * cutting back to the still. A new layer preloads invisibly, crossfades
 * over the previous scene, then the layers beneath it are dropped.
 */
type SceneLayer = {
  uid: number;
  targetKey: string;
  kind: "still" | "video";
  src: string;
  outfitId: number;
  visible: boolean;
};

function greetingByTaipeiHour(): string {
  const hour = taipeiHour();
  if (hour < 5) return "這麼晚還沒睡，主人是想我了嗎？進來坐，檯燈我幫你留著，今晚陪你到天亮。";
  if (hour < 11) return "早安主人！我剛換好今天的穿搭，在沙發上等你。";
  if (hour < 17) return "主人你來啦！下午的陽光最好了，我今天這套夠清涼吧？";
  if (hour < 22) return "晚上好，主人。今天辛苦了，來我房間放鬆一下，我陪你。";
  return "夜深了主人還來看我……那就多待一會兒，靠過來一點，我捨不得你走。";
}

/** Gentle lo-fi chord loop synthesized with WebAudio — no audio files needed. */
class LofiPlayer {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private step = 0;

  start() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    void this.ctx.resume();
    if (this.timer !== null) return;
    const chords: number[][] = [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7-ish
      [164.81, 196.0, 246.94, 293.66], // Em7
    ];
    const playChord = () => {
      if (!this.ctx) return;
      const chord = chords[this.step % chords.length] ?? chords[0]!;
      this.step += 1;
      const now = this.ctx.currentTime;
      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0, now);
      master.gain.linearRampToValueAtTime(0.055, now + 0.4);
      master.gain.linearRampToValueAtTime(0, now + 3.6);
      const filter = this.ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1400;
      master.connect(filter).connect(this.ctx.destination);
      chord.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        osc.type = i === 0 ? "sine" : "triangle";
        osc.frequency.value = freq;
        osc.detune.value = (i - 1.5) * 3;
        osc.connect(master);
        osc.start(now + i * 0.06);
        osc.stop(now + 3.8);
      });
      const melody = chord[2] ? chord[2] * 2 : 523.25;
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = melody;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0, now + 1.2);
      g.gain.linearRampToValueAtTime(0.02, now + 1.45);
      g.gain.linearRampToValueAtTime(0, now + 3.2);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + 1.2);
      osc.stop(now + 3.4);
    };
    playChord();
    this.timer = window.setInterval(playChord, 3600);
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.ctx) void this.ctx.suspend();
  }
}

/** One outfit change per entry: survives remounts within the page,
 *  resets when the room is freshly opened. */
let visitRecorded = false;

export function App() {
  const queryClient = useQueryClient();
  const room = useQuery({ queryKey: ["room"], queryFn: () => api.getRoom({}) });
  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["room"] });

  const [line, setLine] = useState(greetingByTaipeiHour());
  const [lineKey, setLineKey] = useState(0);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [localHearts, setLocalHearts] = useState<number | null>(null);
  const [musicOn, setMusicOn] = useState(false);
  /** Real per-outfit micro-animation video; on unless less motion is asked. */
  const [motionOn, setMotionOn] = useState(
    () =>
      typeof window === "undefined" ||
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [lampGlow, setLampGlow] = useState(true);
  /** Wide screens show the whole portrait scene (contain + ambient
   * blurred fill) instead of cropping it with cover; phones keep
   * the original full-bleed cover. */
  const [isWide, setIsWide] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 768px)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const onChange = () => setIsWide(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  /** Time of day from the clock; re-checked so an open room follows it. */
  const [autoTime, setAutoTime] = useState<TimeOfDay>(() => autoTimeOfDay());
  /** Manual override from the single time button; null = following now. */
  const [manualTime, setManualTime] = useState<TimeOfDay | null>(null);
  const [closeUp, setCloseUp] = useState(false);
  /** Pure-view mode: every overlay hidden except a small restore button. */
  const [uiHidden, setUiHidden] = useState(false);
  /** Dialogue bubble visibility: fades out ~4s after a line appears. */
  const [lineVisible, setLineVisible] = useState(true);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [noteText, setNoteText] = useState("");
  const [noteError, setNoteError] = useState("");
  const [layers, setLayers] = useState<SceneLayer[]>([]);
  const [videoFailedSrc, setVideoFailedSrc] = useState<string | null>(null);
  const [genFailedId, setGenFailedId] = useState<number | null>(null);
  const [visitDone, setVisitDone] = useState(false);
  const playerRef = useRef<LofiPlayer | null>(null);
  const lineIdxRef = useRef(0);
  const shownOutfitRef = useRef<number | null>(null);
  const generatingRef = useRef<number | null>(null);
  const layerUidRef = useRef(0);
  const videoRefs = useRef(new Map<number, HTMLVideoElement>());
  const layerTimersRef = useRef<number[]>([]);
  const noteInputRef = useRef<HTMLTextAreaElement | null>(null);

  const say = (text: string) => {
    setLine(text);
    setLineKey((k) => k + 1);
    setLineVisible(true);
  };

  // A line stays for about 4 seconds, then the bubble fades away and
  // the frame belongs to Mina again; tapping her brings a new line.
  // The countdown pauses while a sheet is open (so a note reply is
  // still there when the sheet closes), in close-up, and in pure view.
  useEffect(() => {
    if (!lineVisible || sheet !== null || closeUp || uiHidden) return;
    const t = window.setTimeout(() => setLineVisible(false), 4000);
    return () => window.clearTimeout(t);
  }, [lineKey, lineVisible, sheet, closeUp, uiHidden]);

  // Keep the auto value honest while the room stays open across a
  // boundary (17:00 into 黃昏, 19:00 into 夜晚, 06:00 into 白天).
  useEffect(() => {
    const t = window.setInterval(() => setAutoTime(autoTimeOfDay()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  const data = room.data;
  const timeOfDay: TimeOfDay = manualTime ?? autoTime;
  const hearts = localHearts ?? data?.hearts ?? 0;
  const outfitId = data?.outfitId ?? 1;
  const outfit = outfitById(outfitId);
  const generatedUrl = data?.outfitImages.find((i) => i.id === outfitId)?.url;
  const outfitSrc = BUNDLED_IMAGES[outfitId] ?? generatedUrl ?? null;
  // The real micro-animation for this outfit, if its video has been
  // generated yet. When it exists (and motion is on) the outfit appears
  // as the animation directly: no still image first, and no cut back
  // to the still when the video ends — it freezes on the last frame.
  // Only outfits without a video yet, motion switched off, or a video
  // that failed to load fall back to the still image.
  const animation = data?.outfitAnimations.find((a) => a.id === outfitId);
  const animationFailed =
    !!animation && videoFailedSrc === animation.url;
  const useAnimation = motionOn && !!animation && !animationFailed;
  const targetScene: Omit<SceneLayer, "uid" | "visible"> | null =
    useAnimation && animation
      ? {
          targetKey: `${outfitId}:video:${animation.url}`,
          kind: "video",
          src: animation.url,
          outfitId,
        }
      : outfitSrc
        ? {
            targetKey: `${outfitId}:still:${outfitSrc}`,
            kind: "still",
            src: outfitSrc,
            outfitId,
          }
        : null;
  const changing = visitDone && targetScene === null;

  const visit = useMutation({
    mutationFn: () => api.recordVisit({}),
    onSuccess: (next) => {
      queryClient.setQueryData(["room"], next);
      setVisitDone(true);
    },
    onError: () => setVisitDone(true),
  });

  useEffect(() => {
    if (visitRecorded) {
      setVisitDone(true);
      return;
    }
    visitRecorded = true;
    visit.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(
    () => () => {
      playerRef.current?.stop();
      for (const t of layerTimersRef.current) window.clearTimeout(t);
    },
    [],
  );

  const changeOutfit = useMutation({
    mutationFn: (id?: number) =>
      api.changeOutfit(id ? { outfitId: id } : {}),
    onSuccess: (next) => queryClient.setQueryData(["room"], next),
    onError: () => say("衣櫃門卡住了，主人再拉一次嘛。"),
  });

  const ensureImage = useMutation({
    mutationFn: (id: number) => api.ensureOutfitImage({ outfitId: id }),
    onSuccess: (res) => {
      generatingRef.current = null;
      if (res.ok) {
        setGenFailedId(null);
        void invalidate();
      } else {
        // Stay on this outfit: auto-skipping is how outfit 26 kept
        // vanishing. The overlay offers a retry instead.
        setGenFailedId(res.outfitId);
        say("這套衣服的拉鍊卡住了，主人按「再試一次」，我馬上換好給你看。");
      }
    },
    onError: (_e, id) => {
      generatingRef.current = null;
      setGenFailedId(id);
      say("換裝換到一半卡住了，主人按「再試一次」嘛。");
    },
  });

  // Announce the outfit whenever it changes; generate its image on first
  // wear (then it is cached forever). Nothing here changes the outfit on
  // its own: one change per entry, then only when the user asks.
  useEffect(() => {
    if (!data || !visitDone) return;
    if (shownOutfitRef.current !== outfitId) {
      const first = shownOutfitRef.current === null;
      shownOutfitRef.current = outfitId;
      if (!first) say(outfit.line);
    }
    if (!outfitSrc && generatingRef.current !== outfitId && genFailedId !== outfitId) {
      generatingRef.current = outfitId;
      ensureImage.mutate(outfitId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, visitDone, outfitId, outfitSrc, genFailedId]);

  // A video that failed to load gets one fresh try next time its
  // outfit is worn again.
  useEffect(() => {
    setVideoFailedSrc(null);
  }, [outfitId]);

  /**
   * Reveal a preloaded layer: fade it in over the previous scene,
   * start its video (plays once, then freezes on the last frame —
   * never loops, never cuts back to a still), pause superseded
   * videos underneath, and drop the covered layers after the fade.
   */
  const revealedRef = useRef(new Set<number>());
  const revealLayer = (uid: number) => {
    if (revealedRef.current.has(uid)) return;
    revealedRef.current.add(uid);
    setLayers((prev) =>
      prev.map((l) => (l.uid === uid ? { ...l, visible: true } : l)),
    );
    for (const [otherUid, el] of videoRefs.current) {
      if (otherUid < uid) el.pause();
    }
    const video = videoRefs.current.get(uid);
    if (video) void video.play().catch(() => {});
    const timer = window.setTimeout(() => {
      setLayers((prev) => {
        const idx = prev.findIndex((l) => l.uid === uid);
        return idx > 0 ? prev.slice(idx) : prev;
      });
    }, 820);
    layerTimersRef.current.push(timer);
  };

  // Push the target scene as a new invisible layer whenever it changes
  // (new outfit, motion toggled, video failed over to the still). The
  // layer reveals itself once loaded, so the previous scene stays on
  // screen during loading and swaps never flash or jump. For animated
  // outfits the target is the video itself — their still image is
  // never pushed, so there is no static-to-animated cut.
  const targetKey = targetScene?.targetKey ?? null;
  useEffect(() => {
    if (!visitDone || !targetScene) return;
    const layer: SceneLayer = {
      ...targetScene,
      uid: ++layerUidRef.current,
      visible: false,
    };
    setLayers((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.targetKey === layer.targetKey) return prev;
      return [...prev.slice(-2), layer];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visitDone, targetKey]);

  useEffect(() => {
    if (sheet === "notes") {
      const t = window.setTimeout(() => noteInputRef.current?.focus(), 350);
      return () => window.clearTimeout(t);
    }
  }, [sheet]);

  const setTime = useMutation({
    mutationFn: (args: { t: TimeOfDay; silent?: boolean }) =>
      api.setTimeOfDay({ timeOfDay: args.t }),
    onSuccess: (next) => queryClient.setQueryData(["room"], next),
    onError: (_e, args) => {
      if (!args.silent) say("窗簾卡住了，主人再拉一次嘛。");
    },
  });

  // The stored time of day can be stale from an earlier visit; while
  // following the clock, quietly bring the record in line with now.
  const storedTime = data?.timeOfDay;
  useEffect(() => {
    if (manualTime === null && storedTime && storedTime !== autoTime) {
      setTime.mutate({ t: autoTime, silent: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualTime, storedTime, autoTime]);

  const tap = useMutation({
    mutationFn: (amount: number) => api.tapMina({ amount }),
    onSuccess: ({ hearts: next }) => {
      setLocalHearts(next);
      void invalidate();
    },
    onError: () => {},
  });

  const addNote = useMutation({
    mutationFn: (text: string) => api.addNote({ text }),
    onSuccess: (next) => {
      setNoteText("");
      setNoteError("");
      queryClient.setQueryData(["room"], next);
      const latest = next.notes[0];
      if (latest) say(latest.reply);
    },
    onError: (e) => setNoteError(e.message),
  });

  const deleteNote = useMutation({
    mutationFn: (id: number) => api.deleteNote({ id }),
    onSuccess: (next) => queryClient.setQueryData(["room"], next),
    onError: () => {},
  });

  const burst = (x: number, y: number, count = 6) => {
    const fresh: Burst[] = Array.from({ length: count }, (_, i) => ({
      id: Date.now() + i,
      x: x + (Math.random() - 0.5) * 14,
      y: y + (Math.random() - 0.5) * 6,
      size: 16 + Math.random() * 18,
      drift: (Math.random() - 0.5) * 40,
    }));
    setBursts((prev) => [...prev.slice(-18), ...fresh]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => !fresh.some((f) => f.id === b.id)));
    }, 1500);
  };

  const tapMina = (x = 50, y = 52) => {
    const next = MINA_LINES[lineIdxRef.current % MINA_LINES.length]!;
    lineIdxRef.current += 1;
    say(next);
    burst(x, y, 7);
    setLocalHearts((h) => (h ?? data?.hearts ?? 0) + 1);
    tap.mutate(1);
  };

  const toggleCloseUp = () => {
    setCloseUp(!closeUp);
    say(
      closeUp
        ? "退回來了？主人害羞了嗎，剛剛靠那麼近，我心跳都變快了。"
        : "靠這麼近……主人的呼吸我都感覺到了。再近一點也可以喔，我不躲。",
    );
  };

  /** Pure view on/off; restoring the UI also brings the line back briefly. */
  const toggleUiHidden = () => {
    if (uiHidden) setLineVisible(true);
    setUiHidden(!uiHidden);
  };

  /** The one time button: cycle 白天 → 黃昏 → 夜晚; landing back on
   *  the clock's own value hands control back to auto. */
  const cycleTime = () => {
    const next =
      TIME_ORDER[(TIME_ORDER.indexOf(timeOfDay) + 1) % TIME_ORDER.length]!;
    setManualTime(next === autoTime ? null : next);
    say(TIME_META[next].line);
    setTime.mutate({ t: next });
  };

  const toggleMusic = () => {
    if (!playerRef.current) playerRef.current = new LofiPlayer();
    if (musicOn) {
      playerRef.current.stop();
      setMusicOn(false);
      say("音樂停了。安靜的時候，主人的心跳聲就變明顯了喔。");
    } else {
      playerRef.current.start();
      setMusicOn(true);
      say("唱片轉起來了，這是我最喜歡的 lo-fi。主人陪我聽，身體跟著搖就好。");
      burst(73, 24, 4);
    }
  };

  const giveDrink = () => {
    say(DRINK_LINES[Math.floor(Math.random() * DRINK_LINES.length)]!);
    burst(42, 60, 5);
    setLocalHearts((h) => (h ?? data?.hearts ?? 0) + 2);
    tap.mutate(2);
  };

  const wearOutfit = (id: number) => {
    setSheet(null);
    if (id === outfitId) {
      say(outfitById(id).line);
      return;
    }
    changeOutfit.mutate(id);
  };

  const hotspots: {
    label: string;
    chip: string;
    box: { left: number; top: number; width: number; height: number };
    dot: { left: number; top: number };
    onClick: () => void;
  }[] = [
    {
      label: `窗戶：目前${TIME_META[timeOfDay].label}，點按切換時段`,
      chip: "窗戶",
      box: { left: 0, top: 10, width: 20, height: 30 },
      dot: { left: 9, top: 20 },
      onClick: cycleTime,
    },
    {
      label: "書架：看留言牆、寫話給 Mina",
      chip: "書架",
      box: { left: 34, top: 9, width: 32, height: 9 },
      dot: { left: 50, top: 13 },
      onClick: () => {
        say(BOOK_LINES[Math.floor(Math.random() * BOOK_LINES.length)]!);
        setSheet("notes");
      },
    },
    {
      label: musicOn ? "唱片機：暫停音樂" : "唱片機：播放 lo-fi 音樂",
      chip: "唱片機",
      box: { left: 64, top: 20, width: 20, height: 10 },
      dot: { left: 74, top: 25 },
      onClick: toggleMusic,
    },
    {
      label: "檯燈：切換燈光氛圍",
      chip: "檯燈",
      box: { left: 84, top: 24, width: 16, height: 12 },
      dot: { left: 91, top: 29 },
      onClick: () => {
        setLampGlow((g) => !g);
        say(LAMP_LINES[Math.floor(Math.random() * LAMP_LINES.length)]!);
        burst(88, 30, 3);
      },
    },
    {
      label: "床：跟 Mina 說晚安",
      chip: "床",
      box: { left: 78, top: 37, width: 22, height: 16 },
      dot: { left: 90, top: 43 },
      onClick: () => {
        say(BED_LINES[Math.floor(Math.random() * BED_LINES.length)]!);
        if (timeOfDay !== "night") {
          setManualTime(autoTime === "night" ? null : "night");
          setTime.mutate({ t: "night" });
        }
      },
    },
    {
      label: "點 Mina 跟她說話",
      chip: "Mina",
      box: { left: 18, top: 28, width: 64, height: 42 },
      dot: { left: 72, top: 56 },
      onClick: () => tapMina(50, 48),
    },
  ];

  const readyIds = new Set([
    ...Object.keys(BUNDLED_IMAGES).map(Number),
    ...(data?.outfitImages.map((i) => i.id) ?? []),
  ]);
  const seenIds = new Set(data?.seenOutfitIds ?? []);
  const animationReadyIds = new Set(
    data?.outfitAnimations.map((a) => a.id) ?? [],
  );
  const thumbFor = (id: number) =>
    BUNDLED_IMAGES[id] ??
    data?.outfitImages.find((i) => i.id === id)?.url ??
    null;
  const topVisibleUid = [...layers].reverse().find((l) => l.visible)?.uid;
  const TimeIcon = TIME_ICON[timeOfDay];

  return (
    <div className="fixed inset-0 overflow-hidden bg-[#241426] text-white">
      {/* Full-bleed scene layers: each new scene preloads invisibly,
          then crossfades over the previous one. Animated outfits are
          video layers from the start — no still image before them,
          and the video stays frozen on its last frame when it ends
          instead of cutting back to a still. */}
      <div aria-hidden={topVisibleUid === undefined} className="absolute inset-0">
        {layers.map((layer) => {
          const layerOutfit = outfitById(layer.outfitId);
          const style = {
            objectFit: isWide && !closeUp ? "contain" : "cover",
            objectPosition: "50% 30%",
            opacity: layer.visible ? 1 : 0,
            transform: closeUp ? "scale(1.45)" : "scale(1)",
            transformOrigin: "50% 42%",
          } as const;
          const className =
            "absolute inset-0 h-full w-full transition-[opacity,transform] duration-700 ease-out";
          const ambientSrc =
            thumbFor(layer.outfitId) ??
            (layer.kind === "still" ? layer.src : null);
          return (
            <div key={layer.uid} className="absolute inset-0">
              {isWide && !closeUp && ambientSrc && (
                <img
                  aria-hidden
                  src={ambientSrc}
                  alt=""
                  draggable={false}
                  className="absolute inset-0 h-full w-full scale-110 object-cover blur-2xl brightness-[0.72] saturate-[1.15] transition-opacity duration-700 ease-out"
                  style={{ opacity: layer.visible ? 1 : 0 }}
                />
              )}
              {layer.kind === "video" ? (
            <video
              key={layer.uid}
              ref={(el) => {
                if (el) videoRefs.current.set(layer.uid, el);
                else videoRefs.current.delete(layer.uid);
              }}
              src={layer.src}
              muted
              playsInline
              preload="auto"
              aria-label={
                layer.uid === topVisibleUid
                  ? `Mina 穿著「${layerOutfit.name}」的微動版：${layer.outfitId === outfitId && animation ? animation.motionLabel : outfitMotion(layerOutfit).label}`
                  : undefined
              }
              aria-hidden={layer.uid !== topVisibleUid}
              onLoadedData={() => revealLayer(layer.uid)}
              onCanPlay={() => revealLayer(layer.uid)}
              onError={() => setVideoFailedSrc(layer.src)}
              className={className}
              style={style}
            />
          ) : (
            <img
              key={layer.uid}
              ref={(el) => {
                if (el && el.complete && el.naturalWidth > 0) {
                  revealLayer(layer.uid);
                }
              }}
              src={layer.src}
              alt={
                layer.uid === topVisibleUid
                  ? `Mina 穿著「${layerOutfit.name}」在她的房間裡，銀白高馬尾、琥珀色眼睛，房間有窗戶、書架、電視、唱片機、檯燈和床`
                  : ""
              }
              onLoad={() => revealLayer(layer.uid)}
              className={className}
              style={style}
              draggable={false}
            />
              )}
            </div>
          );
        })}
      </div>
      {topVisibleUid === undefined && (
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 38%, rgba(231,84,128,0.35), rgba(36,20,38,0) 62%), linear-gradient(180deg, #2c1a33, #1d1424)",
          }}
        />
      )}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{ background: TIME_META[timeOfDay].overlay }}
      />
      {timeOfDay === "night" &&
        STARS.map((s, i) => (
          <span
            key={i}
            aria-hidden
            className="twinkle pointer-events-none absolute rounded-full bg-white"
            style={{
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: s.size,
              height: s.size,
              animationDelay: `${s.delay}s`,
            }}
          />
        ))}
      {lampGlow && timeOfDay !== "day" && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 90% 30%, rgba(255,190,110,0.55), rgba(255,190,110,0) 34%)",
          }}
        />
      )}
      {/* scrims for overlay legibility (gone in close-up / pure view) */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/55 to-transparent transition-opacity duration-500 ${
          closeUp || uiHidden ? "opacity-0" : "opacity-100"
        }`}
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-black/50 via-black/20 to-transparent transition-opacity duration-500 ${
          closeUp || uiHidden ? "opacity-0" : "opacity-100"
        }`}
      />

      {/* Hotspots + bursts live inside the scene frame: on wide
          screens that frame is the contained portrait rectangle, so
          labels stay on the room objects they name. */}
      <div
        className="pointer-events-none absolute"
        style={
          isWide && !closeUp
            ? {
                left: "50%",
                top: "50%",
                width: "min(100vw, calc(100dvh * 0.5625))",
                height: "min(100dvh, calc(100vw * 1.7778))",
                transform: "translate(-50%, -50%)",
              }
            : { inset: 0 }
        }
      >
      {!closeUp &&
        !uiHidden &&
        hotspots.map((h) => (
        <button
          key={h.chip}
          type="button"
          aria-label={h.label}
          onClick={h.onClick}
          className="group pointer-events-auto absolute cursor-pointer rounded-2xl focus-visible:outline-2 focus-visible:outline-white"
          style={{
            left: `${h.box.left}%`,
            top: `${h.box.top}%`,
            width: `${h.box.width}%`,
            height: `${h.box.height}%`,
          }}
        >
          <span
            aria-hidden
            className="hotspot-dot absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur transition group-hover:bg-[var(--accent)]"
            style={{
              left: `${((h.dot.left - h.box.left) / h.box.width) * 100}%`,
              top: `${((h.dot.top - h.box.top) / h.box.height) * 100}%`,
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
            {h.chip}
          </span>
        </button>
        ))}

      {/* heart bursts */}
      {bursts.map((b) => (
        <Heart
          key={b.id}
          aria-hidden
          className="heart-float pointer-events-none absolute fill-[#ff5c8a] text-[#ff5c8a] drop-shadow"
          style={{
            left: `${b.x}%`,
            top: `${b.y}%`,
            width: b.size,
            height: b.size,
            marginLeft: b.drift / 4,
          }}
        />
      ))}
      </div>

      {/* top overlay: pure view keeps only a small restore button,
          close-up keeps only the exit button */}
      {uiHidden ? (
        <header className="absolute inset-x-0 top-0 px-3 pt-safe">
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              aria-label="顯示介面"
              onClick={toggleUiHidden}
              className="flex items-center rounded-full bg-black/35 p-2 text-white/80 opacity-70 backdrop-blur transition hover:opacity-100 focus-visible:opacity-100"
            >
              <Eye size={15} aria-hidden />
            </button>
          </div>
        </header>
      ) : closeUp ? (
        <header className="absolute inset-x-0 top-0 px-3 pt-safe">
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              aria-label="退回全景看房間"
              aria-pressed={closeUp}
              onClick={toggleCloseUp}
              className="flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1.5 text-xs font-bold text-white backdrop-blur"
            >
              <ZoomOut size={13} aria-hidden />
              全景
            </button>
          </div>
        </header>
      ) : (
      <header className="absolute inset-x-0 top-0 px-3 pt-safe">
        <div className="mt-3 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-serif text-lg font-black leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
              Mina 的房間
            </h1>
            <p className="absolute left-3 top-full mt-1.5 inline-flex max-w-[calc(100%-24px)] items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[11px] font-bold backdrop-blur">
              <Sparkles size={13} aria-hidden className="shrink-0" />
              <span className="flex min-w-0 items-center gap-1">
                {visitDone ? (
                  <>
                    <span className="truncate">
                      第 {outfitId}/{TOTAL_OUTFITS} 套 · {outfit.name}
                      <span className="hidden sm:inline"> · {outfit.style}</span>
                    </span>
                    {animation ? (
                      <span className="shrink-0">
                        {animationFailed
                          ? "· 微動載入失敗，顯示靜態版"
                          : motionOn
                            ? `· 微動版${animation.motionLabel ? ` ${animation.motionLabel}` : ""}`
                            : "· 靜態版（微動已關閉）"}
                      </span>
                    ) : (
                      outfitSrc && (
                        <span className="shrink-0">· 微動待生成</span>
                      )
                    )}
                  </>
                ) : (
                  "Mina 換裝迎接主人中…"
                )}
              </span>
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold">
            <span className="flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1.5 backdrop-blur">
              <Heart size={13} className="fill-[#ff7ba3] text-[#ff7ba3]" aria-hidden />
              {hearts}
            </span>
            <span className="rounded-full bg-black/45 px-2.5 py-1.5 backdrop-blur">
              來訪 {data?.visits ?? 0} 次
            </span>
            <button
              type="button"
              aria-label="貼近一點看 Mina"
              aria-pressed={closeUp}
              onClick={toggleCloseUp}
              className="flex items-center gap-1 rounded-full bg-black/45 px-2.5 py-1.5 text-white backdrop-blur"
            >
              <ZoomIn size={13} aria-hidden />
              貼近
            </button>
            <button
              type="button"
              aria-label="隱藏介面，純看 Mina"
              onClick={toggleUiHidden}
              className="flex items-center rounded-full bg-black/45 p-2 text-white backdrop-blur"
            >
              <EyeOff size={13} aria-hidden />
            </button>
          </div>
        </div>
      </header>
      )}

      {/* changing overlay */}
      {changing && (
        <div className="absolute inset-0 flex items-center justify-center px-4">
          {genFailedId === outfitId ? (
            <div className="flex flex-col items-center gap-2.5 rounded-3xl bg-black/60 px-5 py-4 text-center backdrop-blur">
              <p className="text-sm font-bold">
                第 {outfitId} 套「{outfit.name}」的拉鍊卡住了
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label={`再試一次生成第 ${outfitId} 套穿搭`}
                  disabled={ensureImage.isPending}
                  onClick={() => {
                    setGenFailedId(null);
                    generatingRef.current = outfitId;
                    ensureImage.mutate(outfitId);
                  }}
                  className="rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-black text-[var(--on-accent)] disabled:opacity-60"
                >
                  再試一次
                </button>
                <button
                  type="button"
                  aria-label="先換下一套穿搭"
                  onClick={() => changeOutfit.mutate(undefined)}
                  className="rounded-full bg-white/15 px-4 py-2 text-sm font-bold"
                >
                  先換下一套
                </button>
              </div>
            </div>
          ) : (
            <p className="pointer-events-none flex items-center gap-2 rounded-full bg-black/55 px-4 py-2.5 text-sm font-bold backdrop-blur">
              <LoaderCircle size={17} className="animate-spin" aria-hidden />
              Mina 換裝中…第 {outfitId} 套「{outfit.name}」
            </p>
          )}
        </div>
      )}
      {topVisibleUid === undefined && !changing && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p className="flex items-center gap-2 rounded-full bg-black/55 px-4 py-2.5 text-sm font-bold backdrop-blur">
            <LoaderCircle size={17} className="animate-spin" aria-hidden />
            {visitDone
              ? `Mina 換裝中…第 ${outfitId} 套「${outfit.name}」`
              : "Mina 正在換裝迎接主人…"}
          </p>
        </div>
      )}

      {/* bottom overlay: dialogue + controls (gone in close-up / pure view).
          The dialogue is a compact dark frosted-glass bar, at most two
          lines, hugging the bottom; it fades and collapses ~4s after a
          line appears, and tapping Mina brings a new line back. */}
      {!closeUp && !uiHidden && (
      <div className="absolute inset-x-0 bottom-0 px-3 pb-safe">
        <div className="mx-auto mb-3 flex w-full max-w-xl flex-col">
          <div
            aria-hidden={!lineVisible}
            className={`grid transition-all duration-500 ease-out ${
              lineVisible
                ? "mb-2 grid-rows-[1fr] opacity-100"
                : "pointer-events-none mb-0 grid-rows-[0fr] opacity-0"
            }`}
          >
            <div className="min-h-0 overflow-hidden">
              <button
                key={lineKey}
                type="button"
                aria-label="收起對話"
                tabIndex={lineVisible ? 0 : -1}
                onClick={() => setLineVisible(false)}
                className="bubble-in block w-full rounded-2xl rounded-bl-md bg-black/40 px-3.5 py-2 text-left shadow-lg ring-1 ring-white/15 backdrop-blur-md"
              >
                <span
                  role="status"
                  aria-live="polite"
                  className="line-clamp-2 text-sm font-medium leading-snug text-white [text-shadow:0_1px_4px_rgba(0,0,0,0.55)]"
                >
                  <span className="mr-2 text-[11px] font-black tracking-wide text-[#ff9ebb]">
                    Mina
                  </span>
                  {line}
                </span>
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-[1fr_auto_auto] gap-2">
            <button
              type="button"
              aria-label="換下一套穿搭"
              disabled={changeOutfit.isPending || changing}
              onClick={() => changeOutfit.mutate(undefined)}
              className="flex items-center justify-center gap-2 rounded-full bg-[var(--accent)] px-4 py-3 text-sm font-black text-[var(--on-accent)] shadow-lg disabled:opacity-60"
            >
              <Sparkles size={17} aria-hidden />
              換一套
            </button>
            <button
              type="button"
              aria-label={`打開衣櫃，看 ${TOTAL_OUTFITS} 套穿搭`}
              onClick={() => setSheet("wardrobe")}
              className="flex items-center gap-1.5 rounded-full bg-black/50 px-3.5 py-3 text-sm font-bold backdrop-blur"
            >
              <Shirt size={16} aria-hidden />
              衣櫃
            </button>
            <button
              type="button"
              aria-label="打開留言本"
              onClick={() => setSheet("notes")}
              className="flex items-center gap-1.5 rounded-full bg-black/50 px-3.5 py-3 text-sm font-bold backdrop-blur"
            >
              <BookOpen size={16} aria-hidden />
              留言
            </button>
          </div>

          <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
            <button
              type="button"
              aria-label={
                manualTime === null
                  ? `目前${TIME_META[timeOfDay].label}，依現在時間自動判斷，點按切換時段`
                  : `目前${TIME_META[timeOfDay].label}（手動切換），點按切換時段，切回現在時間即恢復自動`
              }
              onClick={cycleTime}
              className={`flex flex-col items-center gap-0.5 whitespace-nowrap rounded-2xl px-1 py-2 text-[11px] font-bold backdrop-blur transition ${
                manualTime === null
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "bg-black/45 text-white"
              }`}
            >
              <TimeIcon size={17} aria-hidden />
              {manualTime === null
                ? `${TIME_META[timeOfDay].label}・自動`
                : TIME_META[timeOfDay].label}
            </button>
            <button
              type="button"
              aria-label={musicOn ? "暫停音樂" : "播放音樂"}
              aria-pressed={musicOn}
              onClick={toggleMusic}
              className={`flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] font-bold backdrop-blur transition ${
                musicOn
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "bg-black/45 text-white"
              }`}
            >
              {musicOn ? (
                <Disc3 size={17} className="spin-slow" aria-hidden />
              ) : (
                <Music size={17} aria-hidden />
              )}
              音樂
            </button>
            <button
              type="button"
              aria-label="跟 Mina 說話"
              onClick={() => tapMina(50, 48)}
              className="flex flex-col items-center gap-0.5 rounded-2xl bg-black/45 px-1 py-2 text-[11px] font-bold text-white backdrop-blur"
            >
              <Heart size={17} className="fill-[#ff7ba3] text-[#ff7ba3]" aria-hidden />
              說話
            </button>
            <button
              type="button"
              aria-label="送 Mina 一杯冰檸檬氣泡水"
              onClick={giveDrink}
              className="flex flex-col items-center gap-0.5 rounded-2xl bg-black/45 px-1 py-2 text-[11px] font-bold text-white backdrop-blur"
            >
              <CupSoda size={17} aria-hidden />
              飲料
            </button>
            <button
              type="button"
              aria-label={motionOn ? "關閉微動，改看靜態版" : "開啟微動版"}
              aria-pressed={motionOn}
              onClick={() => {
                setMotionOn(!motionOn);
                say(
                  motionOn
                    ? "好，靜態版。主人想仔細看的時候就這樣，定格給你看個夠。"
                    : animation
                      ? `微動版開啟囉，這套我會${animation.motionLabel}，是真的我在動，不是整張圖在晃喔，主人盯著看。`
                      : `這套的微動版還在排隊生成，目前完成 ${data?.readyAnimationCount ?? 0}/${TOTAL_OUTFITS} 套。先看靜態版，生成好我會真的動給主人看。`,
                );
              }}
              className={`flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] font-bold backdrop-blur transition ${
                motionOn
                  ? "bg-[var(--accent)] text-[var(--on-accent)]"
                  : "bg-black/45 text-white"
              }`}
            >
              <Waves size={17} aria-hidden />
              微動
            </button>
          </div>
        </div>
      </div>
      )}

      {/* sheets */}
      {sheet !== null && (
        <div className="fixed inset-0 z-40">
          <button
            type="button"
            aria-label="關閉面板"
            onClick={() => setSheet(null)}
            className="absolute inset-0 h-full w-full cursor-default bg-black/50"
          />
          <section
            aria-label={sheet === "wardrobe" ? "Mina 的衣櫃" : "留言牆"}
            className="sheet-in absolute inset-x-0 bottom-0 top-[9%] overflow-y-auto rounded-t-[28px] bg-[var(--surface)] pb-safe text-[var(--text)] shadow-2xl sm:left-1/2 sm:right-auto sm:w-[min(760px,96vw)] sm:-translate-x-1/2"
          >
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[var(--surface)] px-5 pb-3 pt-4">
              <h2 className="flex items-center gap-2 font-serif text-lg font-black">
                {sheet === "wardrobe" && (
                  <>
                    <Shirt size={20} className="text-[var(--accent)]" aria-hidden />
                    Mina 的衣櫃
                  </>
                )}
                {sheet === "notes" && (
                  <>
                    <BookOpen size={20} className="text-[var(--accent)]" aria-hidden />
                    書架上的留言本
                  </>
                )}
              </h2>
              <button
                type="button"
                aria-label="關閉"
                onClick={() => setSheet(null)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg)] ring-1 ring-[var(--border)]"
              >
                <X size={17} aria-hidden />
              </button>
            </div>

            {sheet === "wardrobe" && (
              <div className="px-5 pb-6">
                <p className="text-sm text-[var(--dim)]">
                  共 {TOTAL_OUTFITS} 套清涼穿搭，靜態圖已備好{" "}
                  {data?.readyOutfitCount ?? readyIds.size}/{TOTAL_OUTFITS}{" "}
                  套。微動版是逐套生成的真人小動作影片（撥頭髮、微笑、打哈欠、點頭、眨眼、擺手、伸懶腰、歪頭、吹飛吻等，每套動作不同，不是整張圖晃動），目前完成{" "}
                  {data?.readyAnimationCount ?? 0}/{TOTAL_OUTFITS} 套
                  {(data?.readyOutfitCount ?? 0) < TOTAL_OUTFITS
                    ? "；照主人定的順序，先補齊 100 套靜態圖，再從第 1 套開始逐套做微動版"
                    : data?.animationRedoPending && data.animationRedoId
                      ? `；第 ${data.animationRedoId} 套微動重做生成中（${outfitMotion(outfitById(data.animationRedoId)).label}），新版完成前先保留舊版，其他套裝暫停派發`
                      : data?.animationPendingId
                        ? `；第 ${data.animationPendingId} 套生成中${data.animationRedoId ? `，完成後優先重做第 ${data.animationRedoId} 套微動（${outfitMotion(outfitById(data.animationRedoId)).label}），成功前其他套裝暫停派發，新版成功才換掉舊版` : ""}`
                        : data?.animationRedoId
                          ? `；優先重做第 ${data.animationRedoId} 套微動（${outfitMotion(outfitById(data.animationRedoId)).label}），成功前其他套裝暫停派發，新版成功才換掉舊版，失敗保留舊版`
                          : data?.nextAnimationId
                            ? `；下一套預定第 ${data.nextAnimationId} 套`
                            : ""}
                  。官方一天最多生成 {data?.animationDispatchLimit ?? 2}{" "}
                  套微動，今日微動生成 {data?.animationDispatchToday ?? 0}/
                  {data?.animationDispatchLimit ?? 2}
                  {(data?.animationDispatchToday ?? 0) >=
                  (data?.animationDispatchLimit ?? 2)
                    ? "，已達上限，明天再繼續"
                    : ""}
                  ；排程每 15
                  分鐘檢查一次，依編號順序一支一支派發，失敗的套裝排回佇列依序補齊、不缺號，額度型失敗當天不重試、不燒額度。以一天{" "}
                  {data?.animationDispatchLimit ?? 2} 套估算，還剩約{" "}
                  {TOTAL_OUTFITS -
                    (data?.readyAnimationCount ?? 0) +
                    (data?.animationRedoId ? 1 : 0)}{" "}
                  支、約{" "}
                  {Math.ceil(
                    (TOTAL_OUTFITS -
                      (data?.readyAnimationCount ?? 0) +
                      (data?.animationRedoId ? 1 : 0)) /
                      (data?.animationDispatchLimit ?? 2),
                  )}{" "}
                  天補齊（失敗重試會順延）。已有微動版的套裝會直接以動畫登場，不先顯示靜態圖，播完就停在結尾畫面、不切回靜態，也不會循環播放；底部「微動」按鈕可改看靜態版。每次進房間只換下一套，{TOTAL_OUTFITS}{" "}
                  套輪完才重複；點任何一套可以直接換上，還沒生成的會當場換裝給主人看。
                </p>
                <div
                  className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--border)]"
                  role="progressbar"
                  aria-label="靜態圖備齊進度"
                  aria-valuemin={0}
                  aria-valuemax={TOTAL_OUTFITS}
                  aria-valuenow={data?.readyOutfitCount ?? readyIds.size}
                >
                  <div
                    className="h-full rounded-full bg-[var(--accent)] transition-all"
                    style={{
                      width: `${((data?.readyOutfitCount ?? readyIds.size) / TOTAL_OUTFITS) * 100}%`,
                    }}
                  />
                </div>
                <div
                  className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--border)]"
                  role="progressbar"
                  aria-label="微動版生成進度"
                  aria-valuemin={0}
                  aria-valuemax={TOTAL_OUTFITS}
                  aria-valuenow={data?.readyAnimationCount ?? 0}
                >
                  <div
                    className="h-full rounded-full bg-[#8b5cf6] transition-all"
                    style={{
                      width: `${((data?.readyAnimationCount ?? 0) / TOTAL_OUTFITS) * 100}%`,
                    }}
                  />
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                  {OUTFITS.map((o) => {
                    const thumb = thumbFor(o.id);
                    const current = o.id === outfitId;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        aria-label={`換上第 ${o.id} 套：${o.name}（${o.style}，微動${data?.animationRedoId === o.id ? "重做排隊中，舊版保留到新版成功" : animationReadyIds.has(o.id) ? "已完成" : "待生成"}：${outfitMotion(o).label}）${current ? "，目前穿著中" : ""}`}
                        aria-pressed={current}
                        onClick={() => wearOutfit(o.id)}
                        className={`relative aspect-[3/4] overflow-hidden rounded-2xl text-left ring-2 transition ${
                          current
                            ? "ring-[var(--accent)]"
                            : "ring-transparent hover:ring-[var(--border)]"
                        }`}
                        style={{
                          background: `linear-gradient(160deg, hsl(${o.hue} 75% 72%), hsl(${(o.hue + 40) % 360} 70% 52%))`,
                        }}
                      >
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="absolute inset-0 h-full w-full object-cover"
                            style={{ objectPosition: "50% 25%" }}
                            loading="lazy"
                            draggable={false}
                          />
                        ) : (
                          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 text-white/90">
                            <Shirt size={26} aria-hidden />
                            <span className="text-[10px] font-bold">待生成</span>
                          </span>
                        )}
                        <span className="absolute left-1.5 top-1.5 rounded-full bg-black/50 px-1.5 py-0.5 text-[10px] font-black text-white">
                          {o.id}
                        </span>
                        {current ? (
                          <span className="absolute right-1.5 top-1.5 rounded-full bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-black text-[var(--on-accent)]">
                            穿著中
                          </span>
                        ) : seenIds.has(o.id) ? (
                          <span
                            aria-hidden
                            className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/50 text-white"
                          >
                            <Check size={12} />
                          </span>
                        ) : null}
                        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 pb-1.5 pt-5 text-white">
                          <span className="block truncate text-[11px] font-black leading-tight">
                            {o.name}
                          </span>
                          <span className="block text-[10px] font-medium leading-tight text-white/80">
                            <span className="flex items-center gap-1">
                              {o.style}
                              {data?.animationRedoId === o.id ? (
                                <>
                                  <Waves size={10} aria-hidden />
                                  微動重做中
                                </>
                              ) : animationReadyIds.has(o.id) ? (
                                <>
                                  <Waves size={10} aria-hidden />
                                  微動完成
                                </>
                              ) : (
                                "微動待生成"
                              )}
                            </span>
                            <span className="block truncate">
                              {outfitMotion(o).label}
                            </span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {sheet === "notes" && (
              <div className="px-5 pb-6">
                <p className="text-sm text-[var(--dim)]">
                  寫一句話留給 Mina，她會回覆在下面。
                </p>
                <form
                  className="mt-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!noteText.trim()) {
                      setNoteError("寫一句話給我嘛，主人，空白的我可不收喔。");
                      return;
                    }
                    addNote.mutate(noteText.trim());
                  }}
                >
                  <label htmlFor="note-input" className="sr-only">
                    留言給 Mina
                  </label>
                  <textarea
                    id="note-input"
                    ref={noteInputRef}
                    {...FIELDS.addNote.text}
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    placeholder="主人想跟 Mina 說什麼？"
                    rows={2}
                    className="w-full resize-none rounded-2xl bg-[var(--bg)] px-4 py-3 text-[15px] ring-1 ring-[var(--border)] outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  {noteError && (
                    <p role="alert" className="mt-1.5 text-sm font-medium text-[#d63d6e]">
                      {noteError}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={addNote.isPending}
                    className="mt-2 flex items-center gap-1.5 rounded-full bg-[var(--accent)] px-5 py-2.5 text-sm font-bold text-[var(--on-accent)] disabled:opacity-60"
                  >
                    <Send size={15} aria-hidden />
                    {addNote.isPending ? "Mina 正在看…" : "留給 Mina"}
                  </button>
                </form>

                <div className="mt-4 space-y-3">
                  {room.isPending && (
                    <p className="text-sm text-[var(--dim)]">正在翻留言本…</p>
                  )}
                  {data && data.notes.length === 0 && (
                    <p className="rounded-2xl bg-[var(--bg)] px-4 py-3 text-sm text-[var(--dim)]">
                      留言本還空著。主人寫第一句，我保證馬上回。
                    </p>
                  )}
                  {data?.notes.map((note) => (
                    <article
                      key={note.id}
                      className="rounded-2xl bg-[var(--bg)] px-4 py-3 ring-1 ring-[var(--border)]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[15px] font-medium leading-relaxed">
                          {note.text}
                        </p>
                        <button
                          type="button"
                          aria-label="刪除這則留言"
                          onClick={() => deleteNote.mutate(note.id)}
                          className="shrink-0 rounded-full p-1.5 text-[var(--dim)] hover:text-[#d63d6e]"
                        >
                          <Trash2 size={15} aria-hidden />
                        </button>
                      </div>
                      <p className="mt-2 border-t border-dashed border-[var(--border)] pt-2 text-sm leading-relaxed text-[var(--dim)]">
                        <span className="font-black text-[var(--accent)]">Mina：</span>
                        {note.reply}
                      </p>
                      <p className="mt-1.5 text-xs text-[var(--dim)]">
                        {new Intl.DateTimeFormat("zh-TW", {
                          month: "numeric",
                          day: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        }).format(new Date(note.createdAt))}
                      </p>
                    </article>
                  ))}
                </div>
                <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-[var(--dim)]">
                  <Lamp size={13} aria-hidden />
                  點場景裡的窗戶、書架、唱片機、檯燈、床，都有驚喜
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
