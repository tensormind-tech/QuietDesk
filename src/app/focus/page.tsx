"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Clock,
  CloudRain,
  Coffee,
  Flame,
  Headphones,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipForward,
  Sparkles,
  Trees,
  Volume2,
  VolumeX,
  Waves,
  Wind,
  Zap,
} from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { DooLottie } from "@/components/DooLottie";
import { AskDooDrawer } from "@/components/AskDooDrawer";
import {
  AmbientSoundEngine,
  FOCUS_TOPICS,
  appendFocusSession,
  computeFocusStats,
  playFocusChime,
  readFocusPrefs,
  readFocusSessions,
  saveFocusPrefs,
  type FocusMode,
  type FocusPrefs,
  type FocusSessionRecord,
} from "@/lib/focusStore";
import {
  ItunesAmbientPlayer,
  SOUND_CATEGORIES,
  fetchCategorySounds,
  searchPureSounds,
  type FocusSoundTrack,
  type SoundCategoryId,
} from "@/lib/itunesSounds";
import { recordWatchSeconds } from "@/lib/studyTracker";

const MODE_META: Record<
  FocusMode,
  {
    label: string;
    shortLabel: string;
    accentHex: string;
    trackHex: string;
    pillBg: string;
    pillText: string;
  }
> = {
  focus: {
    label: "Focus",
    shortLabel: "Focus",
    accentHex: "#C5963E",
    trackHex: "#ECE5D5",
    pillBg: "bg-[#F4EAD2]",
    pillText: "text-[#6D4E15]",
  },
  short_break: {
    label: "Short Break",
    shortLabel: "Short",
    accentHex: "#6F8F77",
    trackHex: "#E3EAE4",
    pillBg: "bg-[#E4EFE6]",
    pillText: "text-[#35553E]",
  },
  long_break: {
    label: "Long Break",
    shortLabel: "Long",
    accentHex: "#7A8CA3",
    trackHex: "#E3E7EE",
    pillBg: "bg-[#E7EDF4]",
    pillText: "text-[#354B63]",
  },
};

const DOO_WHISPERS: Record<FocusMode, string[]> = {
  focus: [
    "Doo is reading quietly beside you.",
    "One calm block at a time — no rush.",
    "Your attention is safe here. Just this page.",
    "Slow, steady understanding always wins.",
    "Take a soft breath and stay with the next sentence.",
  ],
  short_break: [
    "Stretch your shoulders and rest your eyes.",
    "Sip a little water while Doo keeps your desk warm.",
    "Let the ideas settle — your brain is organizing them.",
  ],
  long_break: [
    "Wonderful stretch of focus. Step away from the screen for a bit.",
    "Doo saved your spot. Take a real breather.",
  ],
};

function SoundCategoryIcon({
  id,
  className,
}: {
  id: SoundCategoryId;
  className?: string;
}) {
  switch (id) {
    case "rain":
      return <CloudRain className={className} />;
    case "thunder":
      return <Zap className={className} />;
    case "brown":
      return <Wind className={className} />;
    case "ocean":
      return <Waves className={className} />;
    case "fireplace":
      return <Flame className={className} />;
    case "forest":
      return <Trees className={className} />;
    case "silent":
    default:
      return <VolumeX className={className} />;
  }
}

const FOCUS_PRESETS = [15, 25, 45, 50];

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = Math.floor(totalSeconds % 60)
    .toString()
    .padStart(2, "0");
  return `${mins}:${secs}`;
}

function formatHistoryTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function FocusSessionPage() {
  const [prefs, setPrefs] = useState<FocusPrefs>({
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    goal: "Stay deeply focused on one lesson without switching tabs",
    topic: "Python",
    soundEnabled: true,
  });
  const [mode, setMode] = useState<FocusMode>("focus");
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [sessions, setSessions] = useState<FocusSessionRecord[]>([]);
  const [soundCategory, setSoundCategory] = useState<SoundCategoryId>("silent");
  const [soundTracks, setSoundTracks] = useState<FocusSoundTrack[]>([]);
  const [selectedSound, setSelectedSound] = useState<FocusSoundTrack | null>(null);
  const [soundLoading, setSoundLoading] = useState(false);
  const [soundError, setSoundError] = useState<string | null>(null);
  const [soundQuery, setSoundQuery] = useState("");
  const [volume, setVolume] = useState(0.45);
  const [whisperIdx, setWhisperIdx] = useState(0);
  const [banner, setBanner] = useState<string | null>(null);
  const [askOpen, setAskOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);

  const itunesPlayerRef = useRef<ItunesAmbientPlayer | null>(null);
  const fallbackEngineRef = useRef<AmbientSoundEngine | null>(null);
  const activeRunSecondsRef = useRef(0);

  // Hydrate saved preferences & session history
  useEffect(() => {
    const savedPrefs = readFocusPrefs();
    setPrefs(savedPrefs);
    setSecondsLeft(savedPrefs.focusMinutes * 60);
    setSessions(readFocusSessions());
    itunesPlayerRef.current = new ItunesAmbientPlayer();
    fallbackEngineRef.current = new AmbientSoundEngine();
    return () => {
      itunesPlayerRef.current?.stop();
      fallbackEngineRef.current?.stop();
    };
  }, []);

  const getModeDuration = useCallback(
    (m: FocusMode, p = prefs) => {
      if (m === "short_break") return p.shortBreakMinutes * 60;
      if (m === "long_break") return p.longBreakMinutes * 60;
      return p.focusMinutes * 60;
    },
    [prefs]
  );

  const totalDuration = getModeDuration(mode);
  const progress = Math.min(1, Math.max(0, 1 - secondsLeft / Math.max(totalDuration, 1)));
  const stats = useMemo(() => computeFocusStats(sessions), [sessions]);
  const modeMeta = MODE_META[mode];

  // Rotate Doo's quiet companion expressions softly every ~40s
  useEffect(() => {
    const list = DOO_WHISPERS[mode];
    const id = window.setInterval(() => {
      setWhisperIdx((prev) => (prev + 1) % list.length);
    }, 38_000);
    return () => window.clearInterval(id);
  }, [mode]);

  // Keep live volume synced on both iTunes crossfade player & fallback synth
  useEffect(() => {
    itunesPlayerRef.current?.setVolume(volume);
    fallbackEngineRef.current?.setVolume(volume);
  }, [volume]);

  const stopAllSounds = useCallback(() => {
    itunesPlayerRef.current?.stop();
    fallbackEngineRef.current?.stop();
  }, []);

  const playItunesTrack = useCallback(
    async (track: FocusSoundTrack) => {
      setSelectedSound(track);
      setSoundError(null);
      fallbackEngineRef.current?.stop();
      const ok = await itunesPlayerRef.current?.play(track.previewUrl, volume, () => {
        setSoundError("Audio preview unavailable — using gentle built-in ambience.");
        fallbackEngineRef.current?.start(
          track.category === "brown" ? "brown" : "rain",
          volume
        );
      });
      if (!ok) {
        setSoundError("Couldn't start this preview — switched to built-in ambience.");
        fallbackEngineRef.current?.start(
          track.category === "brown" ? "brown" : "rain",
          volume
        );
      }
    },
    [volume]
  );

  const handleSelectCategory = useCallback(
    async (cat: SoundCategoryId) => {
      setSoundCategory(cat);
      setSoundError(null);
      if (cat === "silent") {
        stopAllSounds();
        setSelectedSound(null);
        setSoundTracks([]);
        return;
      }

      setSoundLoading(true);
      try {
        const list = await fetchCategorySounds(cat);
        setSoundTracks(list);
        if (list.length > 0) {
          await playItunesTrack(list[0]);
        } else {
          setSoundError("No pure sound clips matched — playing soft built-in sound.");
          fallbackEngineRef.current?.start(cat === "brown" ? "brown" : "rain", volume);
        }
      } catch {
        setSoundTracks([]);
        setSoundError("iTunes API unreachable — using built-in ambient sound.");
        fallbackEngineRef.current?.start(cat === "brown" ? "brown" : "rain", volume);
      } finally {
        setSoundLoading(false);
      }
    },
    [playItunesTrack, stopAllSounds, volume]
  );

  const handleSearchSounds = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = soundQuery.trim();
    if (!q) return;
    setSoundLoading(true);
    setSoundError(null);
    setSoundCategory("rain");
    try {
      const list = await searchPureSounds(q);
      setSoundTracks(list);
      if (list.length > 0) {
        await playItunesTrack(list[0]);
      } else {
        setSoundError(`No non-music sounds found for "${q}". Try rain, fan, waterfall, or wind.`);
      }
    } catch {
      setSoundError("Could not search iTunes right now. Try again shortly.");
    } finally {
      setSoundLoading(false);
    }
  };

  // Complete interval cleanly
  const handleCompleteInterval = useCallback(() => {
    setRunning(false);
    setHasStarted(false);

    if (prefs.soundEnabled) {
      playFocusChime(mode === "focus" ? "complete" : "break");
    }

    if (mode === "focus") {
      const updated = appendFocusSession({
        mode: "focus",
        durationMinutes: prefs.focusMinutes,
        topic: prefs.topic,
        goal: prefs.goal,
      });
      setSessions(updated);
      // Credit any remaining untracked seconds into QuietDesk's daily watch/focus tracker
      const remainder = prefs.focusMinutes * 60 - activeRunSecondsRef.current;
      if (remainder > 0) {
        recordWatchSeconds("focus-session", Math.min(remainder, 60));
      }
      activeRunSecondsRef.current = 0;

      const todayCount = computeFocusStats(updated).todayCount;
      const nextMode: FocusMode = todayCount % 4 === 0 ? "long_break" : "short_break";
      setBanner(
        nextMode === "long_break"
          ? "Four focus blocks complete. You've earned a calm long break."
          : "Focus session saved. Take a gentle 5-minute breather."
      );
      setMode(nextMode);
      setSecondsLeft(getModeDuration(nextMode));
      setWhisperIdx(0);
    } else {
      setBanner("Break complete. Ready for another quiet block with Doo?");
      setMode("focus");
      setSecondsLeft(getModeDuration("focus"));
      setWhisperIdx(0);
    }
  }, [mode, prefs, getModeDuration]);

  // Core timer tick
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.setTimeout(() => handleCompleteInterval(), 0);
          return 0;
        }
        return prev - 1;
      });
      if (mode === "focus") {
        activeRunSecondsRef.current += 1;
        // Record focus minutes steadily into QuietDesk's streak tracker every 60s
        if (activeRunSecondsRef.current % 60 === 0) {
          recordWatchSeconds("focus-session", 60);
        }
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, handleCompleteInterval]);

  // Calm browser tab title indicator while running
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (running) {
      document.title = `${formatClock(secondsLeft)} · ${modeMeta.label} — QuietDesk`;
    } else {
      document.title = "Focus Session — QuietDesk";
    }
    return () => {
      document.title = "QuietDesk";
    };
  }, [running, secondsLeft, modeMeta.label]);

  const updatePrefs = (patch: Partial<FocusPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveFocusPrefs(next);
      return next;
    });
  };

  const switchMode = (nextMode: FocusMode) => {
    setRunning(false);
    setHasStarted(false);
    setBanner(null);
    setMode(nextMode);
    setSecondsLeft(getModeDuration(nextMode));
    setWhisperIdx(0);
    activeRunSecondsRef.current = 0;
  };

  const handlePresetMinutes = (mins: number) => {
    updatePrefs({ focusMinutes: mins });
    if (mode === "focus") {
      setRunning(false);
      setHasStarted(false);
      setSecondsLeft(mins * 60);
      activeRunSecondsRef.current = 0;
    }
  };

  const handleStartPause = () => {
    setBanner(null);
    if (!running) {
      setHasStarted(true);
      if (prefs.soundEnabled) playFocusChime("click");
    }
    setRunning((r) => !r);
  };

  const handleReset = () => {
    setRunning(false);
    setHasStarted(false);
    setBanner(null);
    setSecondsLeft(getModeDuration(mode));
    activeRunSecondsRef.current = 0;
  };

  // SVG progress ring geometry (thin, Apple-like precision)
  const radius = 122;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - progress);

  const whisperText = banner
    ? banner
    : !running && !hasStarted
      ? mode === "focus"
        ? "Whenever you're ready, Doo will keep you company."
        : "Take a quiet pause before the next block."
      : !running && hasStarted
        ? "Paused — take your time. Doo is saving your spot."
        : DOO_WHISPERS[mode][whisperIdx % DOO_WHISPERS[mode].length];

  const todayHistory = useMemo(
    () => sessions.filter((s) => s.mode === "focus").slice(0, 8),
    [sessions]
  );

  return (
    <div className="relative min-h-screen bg-[#FAF8F4] text-[#1E1D1A] selection:bg-[#F3E3B9]">
      {/* Delicate ambient top warmth (barely perceptible editorial glow) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_70%_55%_at_50%_-10%,rgba(229,205,152,0.22),transparent_72%)]"
      />

      {/* Minimal Header */}
      <header className="relative z-20 mx-auto flex w-full max-w-[1080px] items-center justify-between gap-3 px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3">
          <Link
            href="/feed"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E4DDD0] bg-[#FCFBF7] px-3.5 py-1.5 text-[12.5px] font-medium text-[#3A362D] transition hover:bg-[#F2ECE0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Feed
          </Link>
          <Link href="/feed" className="hidden items-center gap-2 sm:flex">
            <LotusLogo className="h-5 w-6 text-[#1E1D1A]" />
            <span className="text-[16px] font-semibold tracking-[-0.02em] text-[#1E1D1A]">
              QuietDesk
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
            aria-label={prefs.soundEnabled ? "Mute completion chime" : "Enable completion chime"}
            title={prefs.soundEnabled ? "Chime on" : "Chime muted"}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E4DDD0] bg-[#FCFBF7] text-[#5B5548] transition hover:bg-[#F2ECE0] hover:text-[#1E1D1A]"
          >
            {prefs.soundEnabled ? (
              <Bell className="h-3.5 w-3.5" />
            ) : (
              <BellOff className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setAskOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E3D3AE] bg-[#FBF6EA] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#5C4415] transition hover:bg-[#F4E7C9]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#B98524]" />
            Ask Doo
          </button>
        </div>
      </header>

      {/* Main Cozy Sanctuary */}
      <main className="relative z-10 mx-auto w-full max-w-[1080px] px-5 pt-2 pb-16 sm:px-8 lg:pt-6">
        {/* Quiet Headline & Mode Switcher */}
        <div className="flex flex-col items-center text-center">
          <div
            role="tablist"
            aria-label="Timer mode"
            className="inline-flex items-center gap-1 rounded-full border border-[#E7E0D1] bg-[#F3EEE3]/90 p-1"
          >
            {(["focus", "short_break", "long_break"] as FocusMode[]).map((m) => {
              const active = mode === m;
              return (
                <button
                  key={m}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => switchMode(m)}
                  className={`rounded-full px-4 py-1.5 text-[12.5px] font-medium transition duration-200 sm:px-5 ${
                    active
                      ? "bg-white text-[#1E1D1A] shadow-[0_2px_8px_-2px_rgba(32,26,18,0.12)]"
                      : "text-[#6D6658] hover:text-[#1E1D1A]"
                  }`}
                >
                  <span className="hidden sm:inline">{MODE_META[m].label}</span>
                  <span className="sm:hidden">{MODE_META[m].shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Centerpiece Two-Column Card: Doo Companion + Pomodoro Ring */}
        <section className="mt-7 grid grid-cols-1 items-center gap-8 rounded-[32px] border border-[#EAE3D5] bg-[#FDFBF7] p-6 shadow-[0_20px_60px_-36px_rgba(40,32,20,0.18)] sm:p-10 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10 lg:p-12">
          {/* Left: Large Animated Doo Studying Companion (dotLottie v2) */}
          <div className="flex flex-col items-center text-center">
            <div className="relative flex aspect-square w-full max-w-[300px] items-center justify-center rounded-[32px] bg-[#F5F0E5]/80 p-5 sm:max-w-[330px]">
              {/* Soft breathing muted-gold halo when actively focusing */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-6 rounded-full transition-opacity duration-700 ${
                  running
                    ? mode === "focus"
                      ? "bg-[radial-gradient(circle,rgba(214,174,92,0.22)_0%,transparent_72%)] opacity-100"
                      : "bg-[radial-gradient(circle,rgba(111,143,119,0.2)_0%,transparent_72%)] opacity-100"
                    : "opacity-0"
                }`}
              />

              {/* Subtle status badge inside alcove */}
              <span
                className={`absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium ${modeMeta.pillBg} ${modeMeta.pillText}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    running
                      ? mode === "focus"
                        ? "bg-[#C5963E]"
                        : "bg-[#6F8F77]"
                      : "bg-[#A89E8B]"
                  }`}
                />
                {running
                  ? mode === "focus"
                    ? "Focusing"
                    : "Resting"
                  : hasStarted
                    ? "Paused"
                    : "Companion ready"}
              </span>

              <DooLottie
                playing={running}
                speed={mode === "focus" ? 1 : 0.65}
                className="relative z-10 h-full w-full"
              />
            </div>

            {/* Doo's quiet occasional whisper */}
            <p className="mt-5 min-h-[24px] max-w-[300px] text-[13.5px] leading-relaxed text-[#645E52] transition-opacity duration-500">
              {whisperText}
            </p>

            {/* Small subtle Ask Doo button */}
            <button
              type="button"
              onClick={() => setAskOpen(true)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#E5DEC9] bg-white px-3.5 py-1.5 text-[12px] font-medium text-[#4A4336] transition hover:border-[#C5963E]/60 hover:bg-[#FAF4E5]"
            >
              <Sparkles className="h-3 w-3 text-[#B98524]" />
              Ask Doo about {prefs.topic}
            </button>
          </div>

          {/* Right: Crisp Pomodoro Countdown Timer & Controls */}
          <div className="flex flex-col items-center">
            {/* Circular Progress Ring */}
            <div className="relative flex h-[272px] w-[272px] items-center justify-center sm:h-[296px] sm:w-[296px]">
              <svg
                viewBox="0 0 280 280"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="140"
                  cy="140"
                  r={radius}
                  fill="none"
                  stroke={modeMeta.trackHex}
                  strokeWidth="6"
                />
                <circle
                  cx="140"
                  cy="140"
                  r={radius}
                  fill="none"
                  stroke={modeMeta.accentHex}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                  className="transition-[stroke-dashoffset] duration-700 ease-out"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#857D6D]">
                  {modeMeta.label}
                </span>
                <p
                  aria-live="polite"
                  className="mt-1 text-[62px] font-bold leading-none tracking-[-0.045em] tabular-nums text-[#1E1D1A] sm:text-[72px]"
                >
                  {formatClock(secondsLeft)}
                </p>

                {/* 4-Dot Session Cycle Indicator */}
                <div
                  className="mt-4 flex items-center gap-2"
                  aria-label={`Session ${(stats.todayCount % 4) + 1} of 4`}
                >
                  {[0, 1, 2, 3].map((dot) => {
                    const done = dot < stats.cyclePosition;
                    const current = dot === stats.cyclePosition && mode === "focus";
                    return (
                      <span
                        key={dot}
                        className={`h-2 w-2 rounded-full transition-all duration-300 ${
                          done
                            ? "bg-[#C5963E]"
                            : current && running
                              ? "w-5 bg-[#C5963E]"
                              : current
                                ? "bg-[#E2CFA3]"
                                : "bg-[#E5DEC9]"
                        }`}
                      />
                    );
                  })}
                </div>
                <span className="mt-2 text-[11.5px] font-medium text-[#7D7565]">
                  {stats.todayCount} completed today
                </span>
              </div>
            </div>

            {/* Duration Presets (shown calmly while idle in Focus mode) */}
            {mode === "focus" && !running && !hasStarted && (
              <div className="mt-1 flex items-center gap-1.5">
                {FOCUS_PRESETS.map((mins) => {
                  const active = prefs.focusMinutes === mins;
                  return (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => handlePresetMinutes(mins)}
                      className={`rounded-full px-3 py-1 text-[11.5px] font-medium transition ${
                        active
                          ? "bg-[#EFE7D5] font-semibold text-[#5E4414]"
                          : "text-[#827A6A] hover:bg-[#F3EEE3] hover:text-[#1E1D1A]"
                      }`}
                    >
                      {mins}m
                    </button>
                  );
                })}
              </div>
            )}

            {/* Primary Controls: Start / Pause / Resume, Reset, Skip */}
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset timer"
                title="Reset"
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E5DEC9] bg-white text-[#5B5548] transition hover:bg-[#F3EEE3] hover:text-[#1E1D1A]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={handleStartPause}
                className="inline-flex h-12 min-w-[148px] items-center justify-center gap-2 rounded-full bg-[#1F1D19] px-7 text-[14px] font-semibold text-[#FCFBF7] shadow-[0_10px_24px_-12px_rgba(31,29,25,0.55)] transition hover:-translate-y-0.5 hover:bg-[#322F28]"
              >
                {running ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" />
                    Pause
                  </>
                ) : hasStarted ? (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    Resume
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    Start Focus
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCompleteInterval}
                aria-label={mode === "focus" ? "Finish and take break" : "Skip to focus"}
                title={mode === "focus" ? "Finish block" : "Skip break"}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E5DEC9] bg-white text-[#5B5548] transition hover:bg-[#F3EEE3] hover:text-[#1E1D1A]"
              >
                {mode === "focus" ? (
                  <Coffee className="h-4 w-4" />
                ) : (
                  <SkipForward className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Study Goal, Topic & Ambient Atmosphere Strip */}
        <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          {/* Current Goal & Topic */}
          <div className="flex flex-col justify-between gap-4 rounded-[24px] border border-[#EAE3D5] bg-[#FDFBF7] px-6 py-5 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B8271]">
                Current Study Goal
              </p>
              {editingGoal ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setEditingGoal(false);
                  }}
                  className="mt-1.5 flex items-center gap-2"
                >
                  <input
                    autoFocus
                    type="text"
                    value={prefs.goal}
                    maxLength={140}
                    onChange={(e) => updatePrefs({ goal: e.target.value })}
                    onBlur={() => setEditingGoal(false)}
                    aria-label="Current study goal"
                    className="w-full min-w-0 rounded-xl border border-[#C5963E] bg-white px-3 py-1.5 text-[14px] font-medium text-[#1E1D1A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Save goal"
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1F1D19] text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingGoal(true)}
                  className="mt-1 text-left text-[15px] font-medium leading-snug text-[#1E1D1A] transition hover:text-[#8A641D]"
                  title="Click to edit your focus goal"
                >
                  {prefs.goal}
                </button>
              )}
            </div>

            <div className="shrink-0">
              <label
                htmlFor="focus-topic-select"
                className="block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#8B8271]"
              >
                Topic
              </label>
              <select
                id="focus-topic-select"
                value={prefs.topic}
                onChange={(e) => updatePrefs({ topic: e.target.value })}
                className="mt-1 rounded-full border border-[#E4DCC9] bg-[#F5F0E5] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#3C3528] focus:border-[#C5963E] focus:outline-none"
              >
                {FOCUS_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Minimal Ambient Study Atmosphere (iTunes Search API — pure sounds only) */}
          <div className="flex flex-col justify-between gap-3 rounded-[24px] border border-[#EAE3D5] bg-[#FDFBF7] px-6 py-5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B8271]">
                <Headphones className="h-3.5 w-3.5 text-[#B98524]" />
                Focus Sounds
              </span>
              {soundCategory !== "silent" && (
                <div className="flex items-center gap-1.5">
                  <Volume2 className="h-3.5 w-3.5 text-[#7E7666]" />
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={volume}
                    onChange={(e) => setVolume(Number(e.target.value))}
                    aria-label="Ambient volume"
                    className="h-1 w-20 cursor-pointer appearance-none rounded-full bg-[#E5DEC9] accent-[#C5963E]"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleSelectCategory("silent")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                  soundCategory === "silent"
                    ? "bg-[#EFE5CE] font-semibold text-[#5E4414]"
                    : "bg-[#F4F0E7] text-[#665F52] hover:bg-[#EAE3D5] hover:text-[#1E1D1A]"
                }`}
              >
                <VolumeX className="h-3.5 w-3.5" />
                Silent
              </button>
              {SOUND_CATEGORIES.map((cat) => {
                const active = soundCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => void handleSelectCategory(cat.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition ${
                      active
                        ? "bg-[#EFE5CE] font-semibold text-[#5E4414]"
                        : "bg-[#F4F0E7] text-[#665F52] hover:bg-[#EAE3D5] hover:text-[#1E1D1A]"
                    }`}
                  >
                    <SoundCategoryIcon id={cat.id} className="h-3.5 w-3.5" />
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Pure sound search + selectable iTunes preview list */}
            {soundCategory !== "silent" && (
              <div className="mt-1 space-y-2.5 border-t border-[#EFE9DC] pt-3">
                <form onSubmit={handleSearchSounds} className="flex items-center gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-[#E4DCC9] bg-white px-3 py-1.5 focus-within:border-[#C5963E]">
                    <Search className="h-3 w-3 shrink-0 text-[#9A907E]" />
                    <input
                      type="text"
                      value={soundQuery}
                      onChange={(e) => setSoundQuery(e.target.value)}
                      placeholder="Find a sound (waterfall, fan, crickets…)"
                      aria-label="Search pure ambient sounds"
                      className="w-full min-w-0 bg-transparent text-[11.5px] text-[#1E1D1A] placeholder:text-[#9A907E] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={soundLoading || !soundQuery.trim()}
                    className="shrink-0 rounded-full bg-[#1F1D19] px-3 py-1.5 text-[11px] font-semibold text-[#FCFBF7] transition hover:bg-[#322F28] disabled:opacity-40"
                  >
                    Find
                  </button>
                </form>

                {soundLoading ? (
                  <div className="flex items-center gap-2 py-2 text-[11.5px] text-[#7D7565]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B98524]" />
                    Finding pure non-music sounds…
                  </div>
                ) : (
                  soundTracks.length > 0 && (
                    <div className="qd-slim-scroll max-h-36 space-y-1 overflow-y-auto pr-0.5">
                      {soundTracks.map((track) => {
                        const isPlayingThis = selectedSound?.id === track.id;
                        return (
                          <button
                            key={track.id}
                            type="button"
                            onClick={() => void playItunesTrack(track)}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                              isPlayingThis
                                ? "border-[#D7B66E] bg-[#FBF4E3] text-[#1E1D1A]"
                                : "border-transparent bg-[#F6F2E9] text-[#4E483C] hover:bg-[#EEE7D8]"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-semibold leading-tight">
                                {track.title}
                              </p>
                              <p className="truncate text-[10px] text-[#837B6B]">
                                {track.source} · {track.genre}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                                isPlayingThis
                                  ? "bg-[#C5963E] text-white"
                                  : "bg-white text-[#6D6658]"
                              }`}
                            >
                              {isPlayingThis ? "Playing" : "Select"}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )
                )}

                {soundError && (
                  <p className="text-[11px] text-[#9A6B19]">{soundError}</p>
                )}

                <p className="text-[10px] text-[#948B7A]">
                  Seamless looped pure-sound previews via iTunes Search API — music &amp; songs filtered out.
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Daily Focus Statistics & Session History (Editorial & Light) */}
        <section className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
          {/* Compact Daily Stats */}
          <div className="rounded-[24px] border border-[#EAE3D5] bg-[#F7F3EA]/75 p-6">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B8271]">
              Today&apos;s Focus
            </h2>
            <div className="mt-5 space-y-5">
              <div>
                <p className="text-[32px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#1E1D1A]">
                  {stats.todayMinutes}
                  <span className="ml-1 text-[14px] font-medium text-[#7D7565]">min</span>
                </p>
                <p className="mt-1 text-[12px] text-[#6F685A]">Focused today</p>
              </div>
              <div className="h-px bg-[#E6DFCE]" />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[22px] font-bold tabular-nums text-[#1E1D1A]">
                    {stats.todayCount}
                  </p>
                  <p className="text-[12px] text-[#6F685A]">Sessions done</p>
                </div>
                <div className="text-right">
                  <p className="inline-flex items-center gap-1 text-[22px] font-bold tabular-nums text-[#8A641D]">
                    <Flame className="h-4.5 w-4.5 text-[#C5963E]" />
                    {stats.streak}d
                  </p>
                  <p className="text-[12px] text-[#6F685A]">Focus streak</p>
                </div>
              </div>
            </div>
          </div>

          {/* Minimal Session History */}
          <div className="rounded-[24px] border border-[#EAE3D5] bg-[#FDFBF7] p-6">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8B8271]">
                Session History
              </h2>
              <span className="text-[12px] font-medium text-[#8B8271]">
                {stats.totalCount} total completed
              </span>
            </div>

            {todayHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Clock className="h-5 w-5 text-[#C0B6A2]" />
                <p className="mt-2.5 text-[13.5px] font-medium text-[#5A5448]">
                  Your completed sessions will appear quietly here.
                </p>
                <p className="mt-1 text-[12px] text-[#877E6E]">
                  Start a single 25-minute block to build your daily rhythm.
                </p>
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-[#EFE9DC]">
                {todayHistory.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-[#F4EAD2] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D4E15]">
                          {item.topic}
                        </span>
                        <span className="text-[11.5px] tabular-nums text-[#8B8271]">
                          {formatHistoryTime(item.completedAt)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[13px] text-[#3E392F]">
                        {item.goal}
                      </p>
                    </div>
                    <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[#5B5548]">
                      {item.durationMinutes} min
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </main>

      {/* Cozy Contextual Ask Doo Drawer */}
      <AskDooDrawer
        open={askOpen}
        topic={prefs.topic}
        goal={prefs.goal}
        onClose={() => setAskOpen(false)}
      />
    </div>
  );
}
