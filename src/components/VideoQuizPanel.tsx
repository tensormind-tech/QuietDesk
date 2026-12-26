"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Loader2,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { StudyMascot, type MascotPose } from "./StudyMascot";
import { GoogleIcon } from "./GoogleIcon";
import { TurnstileWidget, type TurnstileHandle } from "./TurnstileWidget";
import { formatTimestamp } from "./YouTubeStudyPlayer";
import { formatAuthError, useAuth } from "./AuthProvider";
import { getBuiltinQuiz, type QuizQuestion } from "@/data/videoQuizzes";
import { recordQuizOutcome } from "@/lib/diagnosticEngine";
import {
  playCorrectSound,
  playVictorySound,
  playWrongSound,
  readQuizStats,
  writeQuizStats,
  type QuizProgressStats,
} from "@/lib/quizAudio";

const PRAISE_LINES = [
  "Boom! Nailed it!",
  "Brain leveled up!",
  "Pure intuition!",
  "Locked in — sharp!",
  "Unstoppable focus!",
];

const ENCOURAGE_LINES = [
  "So close! Read the quick tip below.",
  "Good miss — now you'll remember it forever.",
  "Almost! One quick rewatch locks it in.",
];

const CONFETTI_PARTICLES = [
  { dx: "-68px", dy: "-58px", rot: "160deg", color: "#F4B44E" },
  { dx: "-44px", dy: "-78px", rot: "-140deg", color: "#56B97D" },
  { dx: "-16px", dy: "-86px", rot: "190deg", color: "#4D8CE8" },
  { dx: "18px", dy: "-84px", rot: "-200deg", color: "#F28B7E" },
  { dx: "48px", dy: "-74px", rot: "150deg", color: "#F4B44E" },
  { dx: "72px", dy: "-52px", rot: "-160deg", color: "#7B68EE" },
  { dx: "-56px", dy: "-30px", rot: "210deg", color: "#F28B7E" },
  { dx: "58px", dy: "-28px", rot: "-190deg", color: "#56B97D" },
];

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

function renderInlineCode(text: string): React.ReactNode {
  if (!text.includes("`")) return text;
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code
          key={idx}
          className="qd-inline-code rounded-md bg-black/[0.06] px-1.5 py-0.5 font-mono text-[0.9em] font-semibold text-[#1E242E]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function VideoQuizPanel({
  videoId,
  videoTitle,
  videoChannel,
  videoTrack = "python",
  currentSeconds,
  transcriptContext,
  notesSummary,
  onSeekTo,
  onScoreRecorded,
  onOutcomeRecorded,
  darkMode = false,
}: {
  videoId: string;
  videoTitle: string;
  videoChannel: string;
  videoTrack?: string;
  currentSeconds: number;
  transcriptContext: string;
  notesSummary: string;
  onSeekTo: (seconds: number) => void;
  onScoreRecorded?: (score: number, total: number) => void;
  onOutcomeRecorded?: () => void;
  darkMode?: boolean;
}) {
  const { user, signInWithGoogle } = useAuth();
  const builtin = getBuiltinQuiz(videoId);

  const [questions, setQuestions] = useState<QuizQuestion[]>(builtin ?? []);
  const [sourceLabel, setSourceLabel] = useState<"builtin" | "ai">(
    builtin ? "builtin" : "ai"
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<number, number>>({});
  const [phase, setPhase] = useState<"playing" | "summary">("playing");
  const [sessionXp, setSessionXp] = useState(0);
  const [xpBurst, setXpBurst] = useState<string | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const [wrongShakeKey, setWrongShakeKey] = useState(0);
  const [stats, setStats] = useState<QuizProgressStats>({
    totalXp: 0,
    bestStreak: 0,
    currentStreak: 0,
    quizzesCompleted: 0,
    soundEnabled: true,
  });

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAiBuilder, setShowAiBuilder] = useState(!builtin);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  const turnstileRef = useRef<TurnstileHandle | null>(null);

  const endpointUrl = process.env.NEXT_PUBLIC_ASK_API_URL || "/api/ask";
  const requiresTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY);

  useEffect(() => {
    setStats(readQuizStats());
  }, []);

  useEffect(() => {
    const nextBuiltin = getBuiltinQuiz(videoId);
    setQuestions(nextBuiltin ?? []);
    setSourceLabel(nextBuiltin ? "builtin" : "ai");
    setCurrentIdx(0);
    setSelectedMap({});
    setSessionXp(0);
    setPhase("playing");
    setError(null);
    setShowAiBuilder(!nextBuiltin);
  }, [videoId]);

  const activeQuestion = questions[currentIdx];
  const pickedOption = activeQuestion ? selectedMap[currentIdx] : undefined;
  const isAnswered = pickedOption !== undefined;
  const isCorrect = isAnswered && activeQuestion && pickedOption === activeQuestion.correctIndex;

  const correctCount = questions.reduce(
    (acc, q, idx) => (selectedMap[idx] === q.correctIndex ? acc + 1 : acc),
    0
  );

  const updateStats = useCallback((updater: (prev: QuizProgressStats) => QuizProgressStats) => {
    setStats((prev) => {
      const next = updater(prev);
      writeQuizStats(next);
      return next;
    });
  }, []);

  const triggerXpPop = (label: string) => {
    setXpBurst(label);
    setConfettiKey((k) => k + 1);
    window.setTimeout(() => {
      setXpBurst((cur) => (cur === label ? null : cur));
    }, 950);
  };

  const handleSelect = useCallback(
    (optIdx: number) => {
      if (!activeQuestion || isAnswered) return;
      setSelectedMap((prev) => ({ ...prev, [currentIdx]: optIdx }));

      const correct = optIdx === activeQuestion.correctIndex;
      recordQuizOutcome({
        videoId,
        videoTitle,
        track: videoTrack,
        question: activeQuestion.question,
        hintSeconds: activeQuestion.hintSeconds || 0,
        correct,
      });
      onOutcomeRecorded?.();

      if (correct) {
        const nextStreak = stats.currentStreak + 1;
        const streakBonus = nextStreak >= 3 ? 15 : nextStreak === 2 ? 10 : 0;
        const gained = 20 + streakBonus;
        setSessionXp((x) => x + gained);
        updateStats((prev) => ({
          ...prev,
          totalXp: prev.totalXp + gained,
          currentStreak: prev.currentStreak + 1,
          bestStreak: Math.max(prev.bestStreak, prev.currentStreak + 1),
        }));
        if (stats.soundEnabled) playCorrectSound();
        triggerXpPop(streakBonus > 0 ? `+${gained} XP 🔥` : `+${gained} XP`);
      } else {
        setWrongShakeKey((k) => k + 1);
        updateStats((prev) => ({ ...prev, currentStreak: 0 }));
        if (stats.soundEnabled) playWrongSound();
      }
    },
    [
      activeQuestion,
      isAnswered,
      currentIdx,
      stats.currentStreak,
      stats.soundEnabled,
      updateStats,
      videoId,
      videoTitle,
      videoTrack,
      onOutcomeRecorded,
    ]
  );

  const handleNext = useCallback(() => {
    if (currentIdx + 1 < questions.length) {
      setCurrentIdx((i) => i + 1);
    } else {
      const isPerfect = correctCount === questions.length;
      const bonus = isPerfect ? 50 : 15;
      setSessionXp((x) => x + bonus);
      updateStats((prev) => ({
        ...prev,
        totalXp: prev.totalXp + bonus,
        quizzesCompleted: prev.quizzesCompleted + 1,
      }));
      setConfettiKey((k) => k + 1);
      if (stats.soundEnabled) playVictorySound();
      onScoreRecorded?.(correctCount, questions.length);
      setPhase("summary");
    }
  }, [currentIdx, questions.length, correctCount, stats.soundEnabled, updateStats, onScoreRecorded]);

  // Keyboard shortcuts: 1-4 picks option, Enter advances
  useEffect(() => {
    if (phase !== "playing" || !activeQuestion || showAiBuilder) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!isAnswered && ["1", "2", "3", "4"].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (idx < activeQuestion.options.length) {
          handleSelect(idx);
        }
      } else if (isAnswered && e.key === "Enter") {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, activeQuestion, isAnswered, showAiBuilder, handleSelect, handleNext]);

  const handleRetake = () => {
    setSelectedMap({});
    setCurrentIdx(0);
    setSessionXp(0);
    setPhase("playing");
  };

  const toggleSound = () => {
    updateStats((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleGenerateAiQuiz = async () => {
    if (!user || generating) return;
    if (requiresTurnstile && !turnstileToken) {
      setError("Please complete the Cloudflare check below first.");
      return;
    }

    setError(null);
    setGenerating(true);
    try {
      const idToken = await user.getIdToken();
      const res = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          mode: "quiz",
          videoId,
          videoTitle,
          videoChannel,
          timestamp: formatTimestamp(currentSeconds),
          currentSeconds: Math.floor(currentSeconds),
          transcriptContext,
          notesSummary,
          turnstileToken,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(`Unexpected quiz response (${res.status}). Try reloading.`);
      }

      const data = (await res.json()) as {
        quiz?: QuizQuestion[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.quiz) || data.quiz.length === 0) {
        throw new Error(data.error || "Could not generate a quiz right now.");
      }

      setQuestions(data.quiz);
      setSourceLabel("ai");
      setSelectedMap({});
      setCurrentIdx(0);
      setSessionXp(0);
      setPhase("playing");
      setShowAiBuilder(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate quiz.");
    } finally {
      setGenerating(false);
      turnstileRef.current?.reset();
    }
  };

  // Dynamic Doo pose & reaction line
  const liveMascotPose: MascotPose =
    phase === "summary"
      ? correctCount === questions.length
        ? "trophy"
        : correctCount >= Math.ceil(questions.length * 0.66)
          ? "celebrate"
          : "oops"
      : !isAnswered
        ? stats.currentStreak >= 2
          ? "streak"
          : "study"
        : isCorrect
          ? stats.currentStreak >= 3
            ? "streak"
            : "cheer"
          : "oops";

  const liveLine = !isAnswered
    ? stats.currentStreak >= 2
      ? `${stats.currentStreak} in a row! Keep the streak alive.`
      : "Pick the best answer — press 1–4 or click."
    : isCorrect
      ? PRAISE_LINES[(currentIdx + stats.currentStreak) % PRAISE_LINES.length]
      : ENCOURAGE_LINES[currentIdx % ENCOURAGE_LINES.length];

  const progressPct =
    questions.length > 0
      ? Math.round(
          ((phase === "summary" ? questions.length : currentIdx + (isAnswered ? 1 : 0)) /
            questions.length) *
            100
        )
      : 0;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Gamified XP / Streak Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.06] bg-[#FCFBF8] px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <span
            key={`streak-${stats.currentStreak}`}
            className="qd-pop inline-flex items-center gap-1 rounded-full bg-[#FDF0D1] px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-[#A15F06] ring-1 ring-[#E4B35B]/45"
          >
            <Flame className="h-3.5 w-3.5 fill-[#F4A128] text-[#C87809]" />
            {stats.currentStreak}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F4EB] px-2.5 py-1 text-[11px] font-extrabold tabular-nums text-[#1E6A31]">
            <Trophy className="h-3 w-3 text-[#2B8A44]" />
            {stats.totalXp} XP
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={stats.soundEnabled ? "Mute quiz sounds" : "Enable quiz sounds"}
            title={stats.soundEnabled ? "Sound on" : "Sound off"}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#52565E] transition hover:bg-[#F3EFE6]"
          >
            {stats.soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#8E929B]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowAiBuilder((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-[#E5C686]/70 bg-[#FDF6E6] px-2.5 py-1 text-[11px] font-bold text-[#4B340D] transition hover:bg-[#FCE8BE]"
          >
            {!user && <Lock className="h-2.5 w-2.5 text-[#C98216]" />}
            {showAiBuilder ? "Close AI" : "+ AI Quiz"}
          </button>
        </div>
      </div>

      {/* Main Scroll Area */}
      <div className="qd-slim-scroll relative flex-1 space-y-3 overflow-y-auto p-4">
        {/* Optional AI Quiz Builder Drawer */}
        {showAiBuilder && (
          <div className="qd-pop rounded-2xl border border-[#E6C584]/55 bg-[#FDF6E6] p-3.5 text-xs">
            <p className="font-bold text-[#141517]">
              Generate a fresh AI quiz from this lesson
            </p>
            <p className="mt-0.5 leading-relaxed text-[#57492E]">
              Built from{" "}
              <strong>
                {notesSummary
                  ? "your notes & hotspots"
                  : transcriptContext
                    ? "your pasted transcript"
                    : "core concepts of this video"}
              </strong>{" "}
              (uses 1 of your 5 free asks — resets every 12h).
            </p>

            {!user ? (
              <div className="mt-3 space-y-2">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogleSignIn}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2A2C31]"
                >
                  {signingIn ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white">
                      <GoogleIcon className="h-3 w-3" />
                    </span>
                  )}
                  Sign in with Google
                </button>
                <p className="text-center text-[11px] text-[#6B5B3B]">
                  <Lock className="mr-1 inline h-3 w-3" />
                  <Link href="/login" className="underline">
                    Or use email
                  </Link>
                </p>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {requiresTurnstile && (
                  <TurnstileWidget
                    ref={turnstileRef}
                    action="ask_ai"
                    onTokenChange={setTurnstileToken}
                    size="flexible"
                    theme={darkMode ? "dark" : "light"}
                    className="w-full"
                  />
                )}
                <button
                  type="button"
                  disabled={generating || (requiresTurnstile && !turnstileToken)}
                  onClick={() => void handleGenerateAiQuiz()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2A2C31] disabled:opacity-50"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Crafting quiz with Doo…
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5 text-[#F4C465]" />
                      Generate 3-Question AI Quiz
                    </>
                  )}
                </button>
              </div>
            )}

            {error && (
              <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-[11.5px] font-medium text-red-700">
                {error}
              </p>
            )}
          </div>
        )}

        {/* Empty state if no built-in quiz */}
        {questions.length === 0 && !generating && (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-black/10 bg-[#FAF8F4] p-6 text-center text-xs text-[#6B6F78]">
            <StudyMascot pose="cheer" size={128} className="mb-2" />
            <p className="text-[14px] font-extrabold text-[#141517]">
              Ready for a bonus challenge?
            </p>
            <p className="mt-1 max-w-[240px] leading-relaxed">
              Tap <strong>+ AI Quiz</strong> above to build 3 custom questions from this
              video, your notes, or pasted transcript.
            </p>
          </div>
        )}

        {/* Active Single-Card Quiz Flow */}
        {questions.length > 0 && phase === "playing" && activeQuestion && (
          <div className="relative space-y-3">
            {/* Confetti burst anchor */}
            {confettiKey > 0 && (isCorrect || false) && (
              <div
                key={`conf-${confettiKey}`}
                className="pointer-events-none absolute top-14 left-1/2 z-20"
                aria-hidden="true"
              >
                {CONFETTI_PARTICLES.map((p, i) => (
                  <span
                    key={i}
                    className="qd-confetti-piece absolute h-2 w-2 rounded-xs"
                    style={
                      {
                        backgroundColor: p.color,
                        "--dx": p.dx,
                        "--dy": p.dy,
                        "--rot": p.rot,
                      } as React.CSSProperties
                    }
                  />
                ))}
              </div>
            )}

            {/* Floating XP Pop */}
            {xpBurst && (
              <div
                key={`xp-${confettiKey}`}
                className="qd-xp-float pointer-events-none absolute top-12 left-1/2 z-30 rounded-full bg-[#141517] px-3 py-1 text-xs font-extrabold text-[#F8D072] shadow-lg"
              >
                {xpBurst}
              </div>
            )}

            {/* Progress Bar */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[10.5px] font-bold text-[#666A73]">
                <span>
                  {sourceLabel === "builtin" ? "Quick Lesson Quiz" : "Custom AI Quiz"} · Q
                  {currentIdx + 1} of {questions.length}
                </span>
                <span className="tabular-nums text-[#B47412]">{progressPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EFECE5]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#F4B44E] to-[#DF8B1A] transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Live Mascot Cheer Row */}
            <div className="flex items-center gap-3.5 rounded-2xl border border-[#E6C584]/45 bg-gradient-to-r from-[#FDF5E3] to-[#FAF8F4] px-3.5 py-2">
              <StudyMascot
                key={`${liveMascotPose}-${currentIdx}-${isAnswered ? "a" : "q"}`}
                pose={liveMascotPose}
                size={88}
                className="qd-pop shrink-0"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                  Doo says
                </p>
                <p className="mt-0.5 text-[12.5px] font-semibold leading-snug text-[#25282E]">
                  {liveLine}
                </p>
              </div>
            </div>

            {/* Question Card */}
            <article
              key={`qcard-${currentIdx}-${wrongShakeKey}`}
              className={`rounded-2xl border border-black/[0.07] bg-white p-4 shadow-xs ${
                isAnswered && !isCorrect ? "qd-shake border-red-200" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-[14px] font-extrabold leading-snug text-[#141517]">
                  {renderInlineCode(activeQuestion.question)}
                </h3>
                {activeQuestion.hintSeconds > 0 && (
                  <button
                    type="button"
                    onClick={() => onSeekTo(activeQuestion.hintSeconds)}
                    title={`Jump to ${formatTimestamp(activeQuestion.hintSeconds)} in video`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E2EEFC] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#1D4E89] transition hover:bg-[#CFE2FA]"
                  >
                    <Clock className="h-2.5 w-2.5" />
                    {formatTimestamp(activeQuestion.hintSeconds)}
                  </button>
                )}
              </div>

              <div className="mt-3.5 space-y-2">
                {activeQuestion.options.map((opt, oIdx) => {
                  const optCorrect = oIdx === activeQuestion.correctIndex;
                  const optPicked = pickedOption === oIdx;
                  let cls =
                    "border-black/[0.09] bg-[#FAF8F4] text-[#22252B] hover:-translate-y-0.5 hover:border-[#E3A947] hover:bg-[#FDF6E6] hover:shadow-xs";
                  if (isAnswered) {
                    if (optCorrect) {
                      cls =
                        "border-emerald-400 bg-emerald-50 text-emerald-950 font-semibold ring-2 ring-emerald-200";
                    } else if (optPicked) {
                      cls = "border-red-300 bg-red-50 text-red-900";
                    } else {
                      cls = "border-black/[0.04] bg-white/60 text-[#868A93]";
                    }
                  }
                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={isAnswered}
                      onClick={() => handleSelect(oIdx)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[12.5px] leading-snug transition duration-150 ${cls}`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold ${
                          isAnswered && optCorrect
                            ? "bg-emerald-600 text-white"
                            : isAnswered && optPicked
                              ? "bg-red-500 text-white"
                              : "bg-white text-[#4A4E57] ring-1 ring-black/10"
                        }`}
                      >
                        {isAnswered && optCorrect ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : isAnswered && optPicked ? (
                          <XCircle className="h-3.5 w-3.5" />
                        ) : (
                          OPTION_KEYS[oIdx]
                        )}
                      </span>
                      <span className="min-w-0 flex-1">{renderInlineCode(opt)}</span>
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div className="qd-pop mt-3.5 space-y-2.5">
                  <div
                    className={`rounded-xl px-3 py-2.5 text-[12px] leading-relaxed ${
                      isCorrect
                        ? "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200"
                        : "bg-[#FFF6EB] text-[#4E3A1C] ring-1 ring-[#ECCB96]"
                    }`}
                  >
                    <strong className="font-extrabold">
                      {isCorrect ? "Why that's right:" : "Quick takeaway:"}
                    </strong>{" "}
                    {renderInlineCode(activeQuestion.explanation)}
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    {!isCorrect && activeQuestion.hintSeconds > 0 ? (
                      <button
                        type="button"
                        onClick={() => onSeekTo(activeQuestion.hintSeconds)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#E2EEFC] px-3 py-2 text-[11.5px] font-bold text-[#1D4E89] transition hover:bg-[#CFE2FA]"
                      >
                        <Clock className="h-3 w-3" />
                        Rewatch {formatTimestamp(activeQuestion.hintSeconds)}
                      </button>
                    ) : (
                      <span />
                    )}

                    <button
                      type="button"
                      onClick={handleNext}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#2A2C31]"
                    >
                      {currentIdx + 1 < questions.length ? "Next Question" : "See Results"}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </article>
          </div>
        )}

        {/* Grand Finale Summary Screen */}
        {questions.length > 0 && phase === "summary" && (
          <div className="qd-pop relative flex flex-col items-center overflow-hidden rounded-2xl border border-[#E6C584]/55 bg-gradient-to-b from-[#FDF6E6] to-white p-5 text-center shadow-xs">
            <div className="pointer-events-none relative" aria-hidden="true">
              {CONFETTI_PARTICLES.map((p, i) => (
                <span
                  key={`${confettiKey}-${i}`}
                  className="qd-confetti-piece absolute top-10 left-1/2 h-2.5 w-2.5 rounded-xs"
                  style={
                    {
                      backgroundColor: p.color,
                      "--dx": p.dx,
                      "--dy": p.dy,
                      "--rot": p.rot,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            <StudyMascot pose={liveMascotPose} size={136} />

            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#141517] px-3 py-1 text-[11px] font-extrabold text-[#F8D072]">
              <Sparkles className="h-3 w-3" />+{sessionXp} XP earned
            </span>

            <h3 className="mt-2.5 text-[22px] font-extrabold tracking-tight text-[#141517]">
              {correctCount === questions.length
                ? "Perfect Score! Legend."
                : correctCount >= Math.ceil(questions.length * 0.66)
                  ? "Strong Round! Keep Going."
                  : "Great Warm-Up!"}
            </h3>
            <p className="mt-1 text-[13px] font-semibold text-[#555961]">
              {correctCount} / {questions.length} correct · Best streak:{" "}
              <span className="text-[#B56D07]">{stats.bestStreak} 🔥</span>
            </p>

            {/* Quick Missed Review Chips */}
            {correctCount < questions.length && (
              <div className="mt-4 w-full space-y-1.5 rounded-xl bg-[#FAF8F4] p-3 text-left">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A7E87]">
                  Quick rewatch links
                </p>
                {questions.map((q, idx) =>
                  selectedMap[idx] !== q.correctIndex ? (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onSeekTo(q.hintSeconds)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-left text-[11.5px] font-medium text-[#25282E] ring-1 ring-black/[0.06] hover:bg-[#E2EEFC]"
                    >
                      <span className="truncate">
                        Q{idx + 1}: {renderInlineCode(q.question)}
                      </span>
                      <span className="shrink-0 font-bold tabular-nums text-[#1D4E89]">
                        {formatTimestamp(q.hintSeconds)}
                      </span>
                    </button>
                  ) : null
                )}
              </div>
            )}

            <div className="mt-5 flex w-full flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border border-black/[0.12] bg-white px-4 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#F3EFE6]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Retake
              </button>
              <button
                type="button"
                onClick={() => {
                  setPhase("playing");
                  setShowAiBuilder(true);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#141517] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#2A2C31]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F4C465]" />
                Bonus AI Quiz
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
