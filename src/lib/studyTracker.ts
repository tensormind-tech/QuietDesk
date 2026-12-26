import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { getFirebaseDb } from "./firebase";
import type { MascotPose } from "@/components/StudyMascot";

export interface DailyStudyRecord {
  seconds: number;
  videos: string[];
  sessions: number;
}

export interface StudyTrackerData {
  days: Record<string, DailyStudyRecord>;
  bestStreak: number;
  updatedAt?: string;
}

export interface WeeklyBarItem {
  dateKey: string;
  label: string;
  minutes: number;
  metGoal: boolean;
  isToday: boolean;
}

export interface StudySnapshot {
  todayKey: string;
  todaySeconds: number;
  todayMinutes: number;
  goalMinutes: number;
  progressPct: number;
  remainingMinutes: number;
  bonusMinutes: number;
  goalMet: boolean;
  currentStreak: number;
  bestStreak: number;
  weeklyMinutes: number;
  uniqueVideosToday: number;
  weeklyBars: WeeklyBarItem[];
}

export interface DooMotivation {
  pose: MascotPose;
  badge: string;
  headline: string;
  line: string;
  tone: "idle" | "warm" | "fire" | "celebrate";
}

const STORAGE_KEY = "quietdesk-study-tracker-v1";
const STREAK_MIN_SECONDS = 60; // Count a day toward streak after 1+ focused minute
const MAX_DAYS_KEPT = 30;
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function toLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function emptyTracker(): StudyTrackerData {
  return { days: {}, bestStreak: 0 };
}

function pruneOldDays(data: StudyTrackerData): StudyTrackerData {
  const keys = Object.keys(data.days).sort();
  if (keys.length <= MAX_DAYS_KEPT) return data;
  const keep = new Set(keys.slice(-MAX_DAYS_KEPT));
  const nextDays: Record<string, DailyStudyRecord> = {};
  for (const k of keys) {
    if (keep.has(k)) nextDays[k] = data.days[k];
  }
  return { ...data, days: nextDays };
}

export function readLocalStudyData(): StudyTrackerData {
  if (typeof window === "undefined") return emptyTracker();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyTracker();
    const parsed = JSON.parse(raw) as Partial<StudyTrackerData>;
    if (!parsed || typeof parsed.days !== "object" || parsed.days === null) {
      return emptyTracker();
    }
    return {
      days: parsed.days,
      bestStreak: typeof parsed.bestStreak === "number" ? parsed.bestStreak : 0,
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : undefined,
    };
  } catch {
    return emptyTracker();
  }
}

export function writeLocalStudyData(data: StudyTrackerData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pruneOldDays(data)));
  } catch {}
}

export function mergeStudyData(
  local: StudyTrackerData,
  remote: StudyTrackerData | null
): StudyTrackerData {
  if (!remote) return local;
  const allKeys = new Set([...Object.keys(local.days), ...Object.keys(remote.days)]);
  const mergedDays: Record<string, DailyStudyRecord> = {};
  for (const k of allKeys) {
    const a = local.days[k];
    const b = remote.days[k];
    if (a && !b) {
      mergedDays[k] = a;
    } else if (!a && b) {
      mergedDays[k] = b;
    } else if (a && b) {
      const vids = Array.from(new Set([...(a.videos || []), ...(b.videos || [])])).slice(
        0,
        25
      );
      mergedDays[k] = {
        seconds: Math.max(Number(a.seconds) || 0, Number(b.seconds) || 0),
        videos: vids,
        sessions: Math.max(Number(a.sessions) || 0, Number(b.sessions) || 0),
      };
    }
  }
  return pruneOldDays({
    days: mergedDays,
    bestStreak: Math.max(local.bestStreak || 0, remote.bestStreak || 0),
    updatedAt: new Date().toISOString(),
  });
}

function computeStreaks(
  days: Record<string, DailyStudyRecord>,
  priorBest: number
): { current: number; best: number } {
  const today = new Date();
  let current = 0;

  // Allow streak to continue if today hasn't crossed 1 min yet but yesterday did
  const todayKey = toLocalDateKey(today);
  const todaySec = Number(days[todayKey]?.seconds) || 0;
  const startOffset = todaySec >= STREAK_MIN_SECONDS ? 0 : 1;

  for (let i = startOffset; i < MAX_DAYS_KEPT; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = toLocalDateKey(d);
    const sec = Number(days[key]?.seconds) || 0;
    if (sec >= STREAK_MIN_SECONDS) {
      current++;
    } else {
      break;
    }
  }

  return { current, best: Math.max(priorBest || 0, current) };
}

export function recordWatchSeconds(
  videoId: string,
  deltaSeconds: number
): StudyTrackerData {
  // Clamp each active playback tick strictly to prevent seek spikes
  const safeDelta = Math.max(0, Math.min(5, Math.round(deltaSeconds)));
  const data = readLocalStudyData();
  if (safeDelta <= 0) return data;

  const key = toLocalDateKey();
  const prev = data.days[key] ?? { seconds: 0, videos: [], sessions: 0 };
  const videos = prev.videos.includes(videoId)
    ? prev.videos
    : [...prev.videos, videoId].slice(-25);

  const nextDays: Record<string, DailyStudyRecord> = {
    ...data.days,
    [key]: {
      seconds: (Number(prev.seconds) || 0) + safeDelta,
      videos,
      sessions: prev.sessions || 1,
    },
  };

  const { best } = computeStreaks(nextDays, data.bestStreak);
  const next = pruneOldDays({
    days: nextDays,
    bestStreak: best,
    updatedAt: new Date().toISOString(),
  });
  writeLocalStudyData(next);
  return next;
}

export async function fetchCloudStudyData(
  uid: string | null
): Promise<StudyTrackerData> {
  const local = readLocalStudyData();
  if (!uid) return local;
  const db = getFirebaseDb();
  if (!db) return local;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return local;
    const raw = snap.data().studyStats as Partial<StudyTrackerData> | undefined;
    if (!raw || typeof raw !== "object" || !raw.days || typeof raw.days !== "object") {
      return local;
    }
    const merged = mergeStudyData(local, {
      days: raw.days as Record<string, DailyStudyRecord>,
      bestStreak: typeof raw.bestStreak === "number" ? raw.bestStreak : 0,
    });
    writeLocalStudyData(merged);
    return merged;
  } catch {
    return local;
  }
}

export async function syncCloudStudyData(
  uid: string | null,
  data: StudyTrackerData
): Promise<void> {
  if (!uid) return;
  const db = getFirebaseDb();
  if (!db) return;
  try {
    await setDoc(
      doc(db, "users", uid),
      {
        studyStats: {
          days: pruneOldDays(data).days,
          bestStreak: data.bestStreak || 0,
          updatedAt: new Date().toISOString(),
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Keep local tracker silently if Firestore write is unavailable
  }
}

export function getStudySnapshot(
  goalMinutesRaw: number | undefined,
  data?: StudyTrackerData
): StudySnapshot {
  const store = data ?? readLocalStudyData();
  const goalMinutes = Math.max(5, Math.min(240, Math.round(goalMinutesRaw || 30)));
  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const todayRec = store.days[todayKey];
  const todaySeconds = Number(todayRec?.seconds) || 0;
  const todayMinutes = Math.floor(todaySeconds / 60);
  const goalSeconds = goalMinutes * 60;
  const progressPct = Math.min(100, Math.round((todaySeconds / goalSeconds) * 100));
  const goalMet = todaySeconds >= goalSeconds;
  const remainingMinutes = goalMet ? 0 : Math.max(1, Math.ceil((goalSeconds - todaySeconds) / 60));
  const bonusMinutes = goalMet ? Math.max(0, todayMinutes - goalMinutes) : 0;

  const { current: currentStreak, best: bestStreak } = computeStreaks(
    store.days,
    store.bestStreak
  );

  const weeklyBars: WeeklyBarItem[] = [];
  let weeklySeconds = 0;
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = toLocalDateKey(d);
    const sec = Number(store.days[key]?.seconds) || 0;
    weeklySeconds += sec;
    const mins = Math.round(sec / 60);
    weeklyBars.push({
      dateKey: key,
      label: DAY_LABELS[d.getDay()],
      minutes: mins,
      metGoal: sec >= goalSeconds,
      isToday: i === 0,
    });
  }

  return {
    todayKey,
    todaySeconds,
    todayMinutes,
    goalMinutes,
    progressPct,
    remainingMinutes,
    bonusMinutes,
    goalMet,
    currentStreak,
    bestStreak,
    weeklyMinutes: Math.round(weeklySeconds / 60),
    uniqueVideosToday: todayRec?.videos?.length ?? 0,
    weeklyBars,
  };
}

export function getDooMotivation(snap: StudySnapshot, variant = 0): DooMotivation {
  if (snap.goalMet) {
    const lines = [
      snap.bonusMinutes > 0
        ? `You smashed your ${snap.goalMinutes}-min target and stacked +${snap.bonusMinutes} bonus min.`
        : `You hit your full ${snap.goalMinutes}-min goal today. One more short quiz locks it in!`,
      "Consistency compounds faster than cramming — your future self is grateful.",
      "Goal complete! Take a quick stretch or lock in one takeaway note before wrapping up.",
    ];
    return {
      pose: "cheer",
      badge: "Goal Crushed",
      headline: `Awesome work! ${snap.todayMinutes} min focused today`,
      line: lines[variant % lines.length],
      tone: "celebrate",
    };
  }

  if (snap.todaySeconds === 0) {
    const lines = [
      "Even 5 distraction-free minutes breaks the ice — press play and let momentum do the rest.",
      "No Shorts, no sidebar traps. One focused video beats an hour of random scrolling.",
      "Pick a lesson and watch your ring light up — Doo is tracking every real minute.",
    ];
    return {
      pose: "wave",
      badge: `0 / ${snap.goalMinutes} min`,
      headline:
        snap.currentStreak >= 1
          ? `Keep your ${snap.currentStreak}-day streak alive!`
          : "Ready for your first focused session?",
      line: lines[variant % lines.length],
      tone: "idle",
    };
  }

  if (snap.progressPct < 30) {
    const lines = [
      "Starting is the hardest part — you're already moving. Keep the video rolling!",
      `Just ${snap.remainingMinutes} min to go. Pause once to write a note and boost recall.`,
    ];
    return {
      pose: "study",
      badge: `${snap.progressPct}% of goal`,
      headline: `Great start! ${snap.remainingMinutes} min left today`,
      line: lines[variant % lines.length],
      tone: "warm",
    };
  }

  if (snap.progressPct < 65) {
    const lines = [
      `You're deep in the focus zone — only ${snap.remainingMinutes} min left to hit ${snap.goalMinutes} min.`,
      "Real intuition clicks right here. Snap a tricky slide or ask Doo if anything feels fuzzy!",
    ];
    return {
      pose: "focus",
      badge: `${snap.progressPct}% of goal`,
      headline: `Momentum is real — ${snap.remainingMinutes} min to go`,
      line: lines[variant % lines.length],
      tone: "warm",
    };
  }

  const lines = [
    `Almost there! Just ${snap.remainingMinutes} more focused minute${snap.remainingMinutes === 1 ? "" : "s"} to complete your ring.`,
    `Finish strong — ${snap.remainingMinutes} min left and today's victory is yours!`,
  ];
  return {
    pose: "streak",
    badge: "Final Stretch",
    headline: `So close! ${snap.remainingMinutes} min from ${snap.goalMinutes}m`,
    line: lines[variant % lines.length],
    tone: "fire",
  };
}
