export interface QuizAttemptRecord {
  id: string;
  videoId: string;
  videoTitle: string;
  track: string;
  question: string;
  hintSeconds: number;
  correct: boolean;
  answeredAt: string;
}

export interface DiagnosticSignalInput {
  seconds: number;
  label: string;
  kind: "note" | "snap" | "ai";
}

export interface ConfusionWindow {
  windowStart: number;
  windowEnd: number;
  timestamp: string;
  severity: number;
  missedQuizCount: number;
  aiAskCount: number;
  snapCount: number;
  noteCount: number;
  headline: string;
  drillPrompt: string;
}

export interface VideoDiagnostic {
  status: "mastered" | "needs_review" | "warming_up" | "empty";
  statusLabel: string;
  readinessScore: number | null;
  totalQuizAttempts: number;
  correctQuizCount: number;
  missedQuizCount: number;
  aiAskCount: number;
  snapCount: number;
  noteCount: number;
  weakMoments: ConfusionWindow[];
  revisionSteps: string[];
}

export interface GlobalReviewLesson {
  videoId: string;
  videoTitle: string;
  track: string;
  attempts: number;
  correct: number;
  missed: number;
  accuracyPct: number;
  lastAttemptAt: string;
}

const STORAGE_KEY = "quietdesk-diagnostics-v1";
const MAX_RECORDS = 150;

function formatSec(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function readQuizAttempts(): QuizAttemptRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as QuizAttemptRecord[]) : [];
  } catch {
    return [];
  }
}

export function recordQuizOutcome(
  entry: Omit<QuizAttemptRecord, "id" | "answeredAt">
): QuizAttemptRecord[] {
  const existing = readQuizAttempts();
  // Deduplicate latest answer per exact videoId + question so retakes reflect current mastery
  const filtered = existing.filter(
    (item) => !(item.videoId === entry.videoId && item.question === entry.question)
  );
  const next: QuizAttemptRecord[] = [
    {
      ...entry,
      id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      answeredAt: new Date().toISOString(),
    },
    ...filtered,
  ].slice(0, MAX_RECORDS);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function buildVideoDiagnostic(args: {
  videoId: string;
  videoTitle: string;
  signals: DiagnosticSignalInput[];
  allAttempts: QuizAttemptRecord[];
}): VideoDiagnostic {
  const { videoId, videoTitle, signals, allAttempts } = args;
  const attempts = allAttempts.filter((a) => a.videoId === videoId);
  const missed = attempts.filter((a) => !a.correct);
  const correctCount = attempts.length - missed.length;

  const aiSignals = signals.filter((s) => s.kind === "ai");
  const snapSignals = signals.filter((s) => s.kind === "snap");
  const noteSignals = signals.filter((s) => s.kind === "note");

  // Group all struggle evidence into 60-second confusion windows
  const buckets = new Map<
    number,
    {
      missed: QuizAttemptRecord[];
      ai: DiagnosticSignalInput[];
      snap: DiagnosticSignalInput[];
      note: DiagnosticSignalInput[];
    }
  >();

  const ensure = (sec: number) => {
    const start = Math.floor(Math.max(0, sec) / 60) * 60;
    let b = buckets.get(start);
    if (!b) {
      b = { missed: [], ai: [], snap: [], note: [] };
      buckets.set(start, b);
    }
    return b;
  };

  for (const m of missed) ensure(m.hintSeconds).missed.push(m);
  for (const s of aiSignals) ensure(s.seconds).ai.push(s);
  for (const s of snapSignals) ensure(s.seconds).snap.push(s);
  for (const s of noteSignals) ensure(s.seconds).note.push(s);

  const weakMoments: ConfusionWindow[] = [];
  for (const [windowStart, b] of buckets.entries()) {
    const severity =
      b.missed.length * 3 + b.ai.length * 2 + b.snap.length * 1 + b.note.length * 1;
    // Flag as a confusion hotspot when proven gap (missed quiz), AI ask, or 2+ signals stack up
    if (b.missed.length === 0 && b.ai.length === 0 && severity < 2) continue;

    const firstSec =
      b.missed[0]?.hintSeconds ??
      b.ai[0]?.seconds ??
      b.snap[0]?.seconds ??
      b.note[0]?.seconds ??
      windowStart;
    const timestamp = formatSec(firstSec);
    const headline =
      b.missed[0]?.question.replace(/`/g, "").slice(0, 86) ||
      b.ai[0]?.label.slice(0, 86) ||
      b.snap[0]?.label.slice(0, 86) ||
      b.note[0]?.label.slice(0, 86) ||
      `Dense moment around ${timestamp}`;

    const drillPrompt =
      b.missed.length > 0
        ? `I missed this quiz concept from "${videoTitle}" around ${timestamp}: "${b.missed[0].question.replace(/`/g, "")}". Diagnose the likely misconception, explain it simply with one analogy, and give me 1 quick follow-up check question.`
        : `Around ${timestamp} in "${videoTitle}", I paused with notes/questions ("${headline}"). Summarize the core concept here and quiz me with 1 quick check question.`;

    weakMoments.push({
      windowStart,
      windowEnd: windowStart + 60,
      timestamp,
      severity,
      missedQuizCount: b.missed.length,
      aiAskCount: b.ai.length,
      snapCount: b.snap.length,
      noteCount: b.note.length,
      headline,
      drillPrompt,
    });
  }

  weakMoments.sort((a, b) => b.severity - a.severity || a.windowStart - b.windowStart);
  const topWeak = weakMoments.slice(0, 3);

  let status: VideoDiagnostic["status"] = "empty";
  let statusLabel = "No Signals Yet";
  let readinessScore: number | null = null;

  if (attempts.length > 0) {
    const accuracy = correctCount / attempts.length;
    // Penalize unresolved AI friction slightly so readiness reflects both accuracy & effort
    const frictionPenalty = Math.min(0.2, aiSignals.length * 0.04);
    readinessScore = Math.max(
      10,
      Math.min(100, Math.round((accuracy * 100) - frictionPenalty * 100 + (noteSignals.length > 0 ? 5 : 0)))
    );
    if (missed.length === 0 && attempts.length >= 2) {
      status = "mastered";
      statusLabel = "Mastered";
      readinessScore = Math.max(readinessScore, 92);
    } else {
      status = "needs_review";
      statusLabel = missed.length === 1 ? "1 Gap Found" : `${missed.length} Gaps Found`;
    }
  } else if (signals.length > 0) {
    status = "warming_up";
    statusLabel = "Take Quiz to Diagnose";
  }

  const revisionSteps: string[] = [];
  if (topWeak.length > 0) {
    revisionSteps.push(
      `Rewatch ${topWeak[0].timestamp} first — that's your highest-friction moment in this lesson.`
    );
  }
  if (missed.length > 0) {
    revisionSteps.push(
      `Use "Drill with Doo" to unpack the ${missed.length === 1 ? "missed concept" : `${missed.length} missed concepts`}, then retake the Quiz.`
    );
  } else if (attempts.length === 0) {
    revisionSteps.push(
      "Open the Quiz tab and answer 3 quick conceptual checks to measure true retention."
    );
  }
  if (snapSignals.length === 0 && noteSignals.length === 0) {
    revisionSteps.push(
      "Capture 1 key slide or write a 1-sentence takeaway in your own words before moving on."
    );
  } else {
    revisionSteps.push(
      "Export your Markdown notes to lock in clickable rewatch timestamps for spaced review."
    );
  }

  return {
    status,
    statusLabel,
    readinessScore,
    totalQuizAttempts: attempts.length,
    correctQuizCount: correctCount,
    missedQuizCount: missed.length,
    aiAskCount: aiSignals.length,
    snapCount: snapSignals.length,
    noteCount: noteSignals.length,
    weakMoments: topWeak,
    revisionSteps: revisionSteps.slice(0, 3),
  };
}

export function getGlobalReviewLessons(): GlobalReviewLesson[] {
  const attempts = readQuizAttempts();
  const byVideo = new Map<string, QuizAttemptRecord[]>();
  for (const a of attempts) {
    const arr = byVideo.get(a.videoId) ?? [];
    arr.push(a);
    byVideo.set(a.videoId, arr);
  }

  const lessons: GlobalReviewLesson[] = [];
  for (const [videoId, list] of byVideo.entries()) {
    const correct = list.filter((i) => i.correct).length;
    const missed = list.length - correct;
    if (missed === 0) continue;
    const latest = list.reduce((a, b) => (a.answeredAt > b.answeredAt ? a : b));
    lessons.push({
      videoId,
      videoTitle: latest.videoTitle || `YouTube Lesson (${videoId})`,
      track: latest.track || "python",
      attempts: list.length,
      correct,
      missed,
      accuracyPct: Math.round((correct / list.length) * 100),
      lastAttemptAt: latest.answeredAt,
    });
  }

  return lessons.sort((a, b) => b.missed - a.missed || (a.lastAttemptAt < b.lastAttemptAt ? 1 : -1)).slice(0, 3);
}
