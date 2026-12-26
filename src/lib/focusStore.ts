export type FocusMode = "focus" | "short_break" | "long_break";
export type AmbientMode = "silent" | "rain" | "brown" | "library";

export interface FocusSessionRecord {
  id: string;
  mode: FocusMode;
  durationMinutes: number;
  topic: string;
  goal: string;
  completedAt: string; // ISO string
  dateKey: string; // YYYY-MM-DD
}

export interface FocusPrefs {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  goal: string;
  topic: string;
  soundEnabled: boolean;
}

const SESSIONS_KEY = "quietdesk-focus-sessions-v1";
const PREFS_KEY = "quietdesk-focus-prefs-v1";

export const FOCUS_TOPICS = [
  "Python",
  "CS50 Computer Science",
  "Calculus & Math",
  "Data Structures & DSA",
  "AI & Machine Learning",
  "Web Development",
  "Cybersecurity",
  "Physics",
  "Exam Revision",
  "Deep Reading",
];

export const DEFAULT_FOCUS_PREFS: FocusPrefs = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  goal: "Stay deeply focused on one lesson without switching tabs",
  topic: "Python",
  soundEnabled: true,
};

export function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function readFocusPrefs(): FocusPrefs {
  if (typeof window === "undefined") return DEFAULT_FOCUS_PREFS;
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_FOCUS_PREFS;
    const parsed = JSON.parse(raw) as Partial<FocusPrefs>;
    return {
      focusMinutes: [15, 25, 45, 50].includes(Number(parsed.focusMinutes))
        ? Number(parsed.focusMinutes)
        : 25,
      shortBreakMinutes: Number(parsed.shortBreakMinutes) || 5,
      longBreakMinutes: Number(parsed.longBreakMinutes) || 15,
      goal: typeof parsed.goal === "string" && parsed.goal.trim()
        ? parsed.goal.slice(0, 140)
        : DEFAULT_FOCUS_PREFS.goal,
      topic: typeof parsed.topic === "string" && parsed.topic.trim()
        ? parsed.topic
        : DEFAULT_FOCUS_PREFS.topic,
      soundEnabled: parsed.soundEnabled !== false,
    };
  } catch {
    return DEFAULT_FOCUS_PREFS;
  }
}

export function saveFocusPrefs(prefs: FocusPrefs): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

export function readFocusSessions(): FocusSessionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as FocusSessionRecord[]) : [];
  } catch {
    return [];
  }
}

export function appendFocusSession(
  record: Omit<FocusSessionRecord, "id" | "completedAt" | "dateKey">
): FocusSessionRecord[] {
  const now = new Date();
  const entry: FocusSessionRecord = {
    ...record,
    id: crypto.randomUUID(),
    completedAt: now.toISOString(),
    dateKey: getTodayKey(now),
  };
  const next = [entry, ...readFocusSessions()].slice(0, 60);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SESSIONS_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function computeFocusStats(sessions: FocusSessionRecord[]) {
  const today = getTodayKey();
  const focusOnly = sessions.filter((s) => s.mode === "focus");
  const todayFocus = focusOnly.filter((s) => s.dateKey === today);
  const todayMinutes = todayFocus.reduce((sum, s) => sum + s.durationMinutes, 0);
  const todayCount = todayFocus.length;

  // Consecutive days with >= 1 completed focus session
  const daySet = new Set(focusOnly.map((s) => s.dateKey));
  let streak = 0;
  const cursor = new Date();
  if (!daySet.has(getTodayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (daySet.has(getTodayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return {
    todayMinutes,
    todayCount,
    totalCount: focusOnly.length,
    streak,
    cyclePosition: todayCount % 4, // 0..3
  };
}

/** Gentle warm bell chime when a Pomodoro interval ends (pure Web Audio, zero external files) */
export function playFocusChime(kind: "complete" | "break" | "click" = "complete"): void {
  if (typeof window === "undefined") return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes =
      kind === "complete"
        ? [523.25, 659.25, 783.99] // C5 - E5 - G5 warm chord
        : kind === "break"
          ? [659.25, 523.25] // gentle downward chime
          : [440];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(
        kind === "click" ? 0.035 : 0.07,
        now + idx * 0.14 + 0.04
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.95);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 1.0);
    });
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1800);
  } catch {}
}

/** Lightweight client-side ambient sound synthesizer (Soft Rain, Brown Noise, Cozy Library) */
export class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  private currentMode: AmbientMode = "silent";

  start(mode: AmbientMode, volume = 0.25): void {
    if (mode === "silent") {
      this.stop();
      return;
    }
    if (this.currentMode === mode && this.ctx && this.gain) {
      this.setVolume(volume);
      return;
    }
    this.stop();
    if (typeof window === "undefined") return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 3;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);

      // Generate noise tailored to each calm study atmosphere
      if (mode === "brown") {
        let last = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          output[i] = (last + 0.02 * white) / 1.02;
          last = output[i];
          output[i] *= 2.8;
        }
      } else {
        // Pink-ish noise base for soft rain / library room tone
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.09;
          b6 = white * 0.115926;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (mode === "rain") {
        filter.type = "bandpass";
        filter.frequency.value = 1150;
        filter.Q.value = 0.55;
      } else if (mode === "library") {
        filter.type = "lowpass";
        filter.frequency.value = 340;
      } else {
        filter.type = "lowpass";
        filter.frequency.value = 480;
      }

      const gain = ctx.createGain();
      const target = Math.max(0.001, Math.min(0.6, volume * 0.35));
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(target, ctx.currentTime + 0.6);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      this.ctx = ctx;
      this.source = source;
      this.gain = gain;
      this.currentMode = mode;
    } catch {}
  }

  setVolume(volume: number): void {
    if (!this.ctx || !this.gain) return;
    const target = Math.max(0.001, Math.min(0.6, volume * 0.35));
    try {
      this.gain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
    } catch {}
  }

  stop(): void {
    const oldCtx = this.ctx;
    const oldSource = this.source;
    const oldGain = this.gain;
    this.ctx = null;
    this.source = null;
    this.gain = null;
    this.currentMode = "silent";
    if (!oldCtx) return;
    try {
      if (oldGain) {
        oldGain.gain.setTargetAtTime(0.0001, oldCtx.currentTime, 0.08);
      }
      window.setTimeout(() => {
        try {
          oldSource?.stop();
          oldCtx.close().catch(() => {});
        } catch {}
      }, 280);
    } catch {}
  }
}
