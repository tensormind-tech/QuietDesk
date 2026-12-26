/** Lightweight zero-asset Web Audio API chimes for Quiz feedback */

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    audioCtx = new AudioCtor();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = "triangle"
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);
  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffset + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export function playCorrectSound() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.16, 0.12, "triangle"); // C5
  playTone(ctx, 659.25, 0.08, 0.18, 0.12, "triangle"); // E5
  playTone(ctx, 783.99, 0.16, 0.28, 0.13, "sine"); // G5
}

export function playWrongSound() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 293.66, 0, 0.15, 0.09, "sine"); // D4
  playTone(ctx, 246.94, 0.11, 0.24, 0.08, "sine"); // B3
}

export function playVictorySound() {
  const ctx = getCtx();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.15, 0.11, "triangle"); // C5
  playTone(ctx, 659.25, 0.09, 0.15, 0.11, "triangle"); // E5
  playTone(ctx, 783.99, 0.18, 0.18, 0.12, "triangle"); // G5
  playTone(ctx, 1046.5, 0.28, 0.42, 0.14, "sine"); // C6
}

export interface QuizProgressStats {
  totalXp: number;
  bestStreak: number;
  currentStreak: number;
  quizzesCompleted: number;
  soundEnabled: boolean;
}

const STATS_KEY = "quietdesk-quiz-stats";

export function readQuizStats(): QuizProgressStats {
  const fallback: QuizProgressStats = {
    totalXp: 0,
    bestStreak: 0,
    currentStreak: 0,
    quizzesCompleted: 0,
    soundEnabled: true,
  };
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<QuizProgressStats>;
    return {
      totalXp: typeof parsed.totalXp === "number" ? parsed.totalXp : 0,
      bestStreak: typeof parsed.bestStreak === "number" ? parsed.bestStreak : 0,
      currentStreak: typeof parsed.currentStreak === "number" ? parsed.currentStreak : 0,
      quizzesCompleted:
        typeof parsed.quizzesCompleted === "number" ? parsed.quizzesCompleted : 0,
      soundEnabled: typeof parsed.soundEnabled === "boolean" ? parsed.soundEnabled : true,
    };
  } catch {
    return fallback;
  }
}

export function writeQuizStats(stats: QuizProgressStats) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {}
}
