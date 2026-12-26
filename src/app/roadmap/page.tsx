"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { StudyMascot } from "@/components/StudyMascot";
import { useAuth } from "@/components/AuthProvider";
import { readLocalOnboardingPrefs, type SkillLevel } from "@/lib/firebase";
import {
  ROADMAP_BLUEPRINTS,
  createRoadmap,
  hydrateRoadmapPlan,
  readSavedRoadmap,
  toggleRoadmapStepComplete,
  type SavedRoadmap,
} from "@/lib/roadmapEngine";
import { getStudySnapshot, readLocalStudyData } from "@/lib/studyTracker";
import { readQuizAttempts } from "@/lib/diagnosticEngine";
import { playCorrectSound, playVictorySound } from "@/lib/quizAudio";

const PACE_OPTIONS = [15, 30, 45, 60] as const;

const LEVEL_OPTIONS: { id: SkillLevel; label: string }[] = [
  { id: "beginner", label: "Beginner" },
  { id: "intermediate", label: "Know Basics" },
  { id: "advanced", label: "Go Deep" },
];

export default function RoadmapPage() {
  const { user } = useAuth();

  const [goalInput, setGoalInput] = useState("");
  const [level, setLevel] = useState<SkillLevel>("beginner");
  const [dailyMinutes, setDailyMinutes] = useState<number>(30);
  const [saved, setSaved] = useState<SavedRoadmap | null>(null);
  const [editing, setEditing] = useState(true);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [todayMinutes, setTodayMinutes] = useState(0);
  const [streak, setStreak] = useState(0);
  const [quizzesToday, setQuizzesToday] = useState(0);

  useEffect(() => {
    const prefs = readLocalOnboardingPrefs();
    if (prefs?.level) setLevel(prefs.level);
    if (prefs?.dailyGoalMinutes) setDailyMinutes(prefs.dailyGoalMinutes);

    const existing = readSavedRoadmap();
    if (existing) {
      setSaved(existing);
      setGoalInput(existing.goalText);
      setLevel(existing.level);
      setDailyMinutes(existing.dailyMinutes);
      setEditing(false);
    }

    const snap = getStudySnapshot(prefs?.dailyGoalMinutes ?? 30, readLocalStudyData());
    setTodayMinutes(snap.todayMinutes);
    setStreak(snap.currentStreak);

    const todayStr = new Date().toISOString().slice(0, 10);
    setQuizzesToday(
      readQuizAttempts().filter((a) => a.answeredAt.slice(0, 10) === todayStr).length
    );
  }, []);

  const plan = useMemo(() => (saved ? hydrateRoadmapPlan(saved) : null), [saved]);

  // Default selected step to current NEXT mission
  useEffect(() => {
    if (!plan) return;
    if (!selectedStepId || !plan.steps.some((s) => s.id === selectedStepId)) {
      const target = plan.steps[Math.min(plan.nextStepIdx, plan.steps.length - 1)];
      if (target) setSelectedStepId(target.id);
    }
  }, [plan, selectedStepId]);

  const handleBuild = (explicitBlueprintId?: string, overrideGoal?: string) => {
    const text = (overrideGoal ?? goalInput).trim();
    const next = createRoadmap(text, level, dailyMinutes, explicitBlueprintId);
    setSaved(next);
    setGoalInput(next.goalText);
    setEditing(false);
    setSelectedStepId(null);
    playCorrectSound();
  };

  const handleToggleDone = (stepId: string) => {
    const wasDone = saved?.completedStepIds.includes(stepId);
    const updated = toggleRoadmapStepComplete(stepId);
    if (!updated) return;
    setSaved(updated);
    const hydrated = hydrateRoadmapPlan(updated);
    if (!wasDone) {
      if (hydrated.completedCount === hydrated.steps.length) playVictorySound();
      else playCorrectSound();
    }
  };

  const selectedStep = plan?.steps.find((s) => s.id === selectedStepId) ?? plan?.steps[0];
  const allDone = Boolean(plan && plan.completedCount >= plan.steps.length);

  // Daily Quests (Duolingo-style habit loop)
  const quests = [
    {
      label: `Watch ${Math.min(15, dailyMinutes)} min today`,
      cur: Math.min(todayMinutes, Math.min(15, dailyMinutes)),
      target: Math.min(15, dailyMinutes),
      xp: 30,
    },
    {
      label: "Answer 1 quiz check",
      cur: Math.min(quizzesToday, 1),
      target: 1,
      xp: 40,
    },
    {
      label: "Complete 1 roadmap step",
      cur: Math.min(plan?.completedCount ?? 0, 1),
      target: 1,
      xp: 50,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#141517]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#FAF8F4]/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href={user ? "/feed" : "/"}
              className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.09] bg-white px-3 py-1.5 text-xs font-semibold text-[#141517] transition hover:bg-[#F3EFE6]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {user ? "My Feed" : "Home"}
            </Link>
            <Link href="/" className="flex items-center gap-2 font-bold text-[#141517]">
              <LotusLogo className="h-6 w-7" />
              <span className="text-[18px] tracking-tight">QuietDesk</span>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF0D1] px-3 py-1.5 text-xs font-extrabold tabular-nums text-[#8A5106] ring-1 ring-[#E4B35B]/45">
              <Flame className="h-3.5 w-3.5 fill-[#F4A128] text-[#C87809]" />
              {streak}d streak
            </span>
            {plan && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F4EA] px-3 py-1.5 text-xs font-extrabold tabular-nums text-[#1E6A31]">
                <Trophy className="h-3.5 w-3.5 text-[#2B8A44]" />
                {plan.totalXpEarned} / {plan.totalXpPossible} XP
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1120px] flex-1 px-4 py-8 sm:px-8">
        {/* Step 1: Doo Interactive Goal Interview Card */}
        {editing || !plan ? (
          <section className="mx-auto max-w-3xl overflow-hidden rounded-[30px] border border-[#E6C584]/55 bg-gradient-to-br from-[#FFFDF9] via-white to-[#FAF3E4] p-6 shadow-[0_20px_50px_-28px_rgba(24,22,18,0.22)] sm:p-9">
            <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
              <StudyMascot pose="wave" size={124} className="shrink-0" />
              <div>
                <span className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold text-[#4A340E]">
                  <Compass className="h-3.5 w-3.5 text-[#C98216]" />
                  Personal Roadmap Planner
                </span>
                <h1 className="mt-2.5 text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#141517] sm:text-[38px]">
                  What do you want to learn?
                </h1>
                <p className="mt-1.5 text-[14.5px] text-[#52565E]">
                  Tell Doo your goal — I&apos;ll pick the best Harvard CS50 course &amp;
                  verified videos and build your step-by-step learning path.
                </p>
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleBuild();
              }}
              className="mt-6 space-y-5"
            >
              <div>
                <label
                  htmlFor="roadmap-goal-input"
                  className="block text-[13px] font-bold text-[#141517]"
                >
                  Describe your learning goal
                </label>
                <input
                  id="roadmap-goal-input"
                  type="text"
                  value={goalInput}
                  onChange={(e) => setGoalInput(e.target.value)}
                  placeholder="e.g., Learn Python & AI, crack coding interviews, master cybersecurity…"
                  className="mt-1.5 w-full rounded-2xl border border-black/[0.12] bg-[#FAF8F4] px-4 py-3.5 text-[14.5px] text-[#141517] outline-none transition placeholder:text-[#8A8E97] focus:border-[#DF9E32] focus:bg-white focus:ring-2 focus:ring-[#FCE8BE]"
                />
              </div>

              {/* 1-Click Quick Path Chips */}
              <div>
                <p className="text-[12px] font-bold text-[#666A73]">Or tap a popular path:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {ROADMAP_BLUEPRINTS.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => handleBuild(bp.id, bp.label)}
                      className="rounded-full border border-[#E5C686]/70 bg-[#FDF6E6] px-3.5 py-1.5 text-[12.5px] font-semibold text-[#47310B] transition hover:-translate-y-0.5 hover:bg-[#FCE8BE]"
                    >
                      {bp.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Level & Daily Pace */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <p className="text-[12.5px] font-bold text-[#141517]">Starting level</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {LEVEL_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLevel(opt.id)}
                        className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition ${
                          level === opt.id
                            ? "bg-[#141517] text-white"
                            : "border border-black/[0.1] bg-white text-[#3C4048] hover:bg-[#F3EFE6]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[12.5px] font-bold text-[#141517]">Daily focus pace</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PACE_OPTIONS.map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setDailyMinutes(mins)}
                        className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold tabular-nums transition ${
                          dailyMinutes === mins
                            ? "bg-[#FCE8BE] text-[#141517] ring-1 ring-[#DF9E32]/60"
                            : "border border-black/[0.1] bg-white text-[#3C4048] hover:bg-[#F3EFE6]"
                        }`}
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-6 py-3.5 text-[14.5px] font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#2A2C31]"
              >
                <Sparkles className="h-4 w-4 text-[#F8D072]" />
                Build My Personalized Roadmap
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </section>
        ) : (
          /* Step 2: Active Winding Duolingo-Style Roadmap */
          <div className="space-y-6">
            {/* Top Recommended Course Summary Banner */}
            <section className="flex flex-col justify-between gap-5 rounded-[28px] border border-[#E6C584]/55 bg-gradient-to-br from-[#FFFDF8] via-[#FDF5E3]/90 to-[#F8EBD0]/75 p-5 shadow-xs sm:p-7 lg:flex-row lg:items-center">
              <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                <StudyMascot
                  pose={allDone ? "trophy" : "streak"}
                  size={104}
                  className="shrink-0"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="qd-amber-badge rounded-full px-2.5 py-0.5 text-[11px] font-bold text-[#4A340E]">
                      Recommended Path
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#52565E] ring-1 ring-black/[0.06]">
                      <Calendar className="h-3 w-3 text-[#C98216]" />~{plan.estimatedDays} days at{" "}
                      {plan.saved.dailyMinutes}m/day
                    </span>
                  </div>
                  <h1 className="mt-2 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-[#141517] sm:text-[32px]">
                    {plan.blueprint.label}
                  </h1>
                  <p className="mt-1 max-w-xl text-[13.5px] leading-relaxed text-[#4E4638]">
                    {plan.blueprint.tagline}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {plan.recommendedSeries && (
                  <Link
                    href={`/study?track=${encodeURIComponent(plan.recommendedSeries.track)}&v=${encodeURIComponent(plan.steps[0].videoId)}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-[#2A2C31]"
                  >
                    <Play className="h-3 w-3 fill-white" />
                    Open {plan.recommendedSeries.shortLabel}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.12] bg-white px-4 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#F3EFE6]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Change Goal
                </button>
              </div>
            </section>

            {/* Daily Quests (Duolingo-style micro-rewards) */}
            <section aria-label="Daily Quests" className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {quests.map((q) => {
                const done = q.cur >= q.target;
                const pct = Math.min(100, Math.round((q.cur / Math.max(1, q.target)) * 100));
                return (
                  <div
                    key={q.label}
                    className={`rounded-2xl border p-4 shadow-2xs ${
                      done
                        ? "border-emerald-300 bg-[#E7F4EA]/75"
                        : "border-black/[0.06] bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#141517]">
                        {done ? (
                          <CheckCircle2 className="h-4 w-4 text-[#1E8E5A]" />
                        ) : (
                          <Target className="h-4 w-4 text-[#C98216]" />
                        )}
                        {q.label}
                      </span>
                      <span className="rounded-full bg-[#FCE8BE] px-2 py-0.5 text-[10px] font-extrabold text-[#6B4408]">
                        +{q.xp} XP
                      </span>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-black/[0.07]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          done
                            ? "bg-[#22A06B]"
                            : "bg-gradient-to-r from-[#F4B44E] to-[#DF8B1A]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Main 2-Column Path + Mission Inspector */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(310px,0.8fr)] lg:items-start">
              {/* Winding Duolingo-Style Milestone Path */}
              <section
                aria-label="Your personalized learning path"
                className="relative rounded-[28px] border border-black/[0.06] bg-white px-5 py-8 shadow-xs sm:px-8"
              >
                <div className="mb-6 flex items-center justify-between gap-2">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                    Your Winding Path
                  </p>
                  <span className="text-[12px] font-bold tabular-nums text-[#52565E]">
                    {plan.completedCount} / {plan.steps.length} steps complete
                  </span>
                </div>

                <div className="relative mx-auto flex max-w-md flex-col items-center gap-7 py-2">
                  {/* Subtle center connector line */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-10 bottom-10 left-1/2 w-[3px] -translate-x-1/2 border-l-2 border-dashed border-[#DFC48F]"
                  />

                  {plan.steps.map((step, idx) => {
                    const done = plan.saved.completedStepIds.includes(step.id);
                    const isNext = idx === plan.nextStepIdx;
                    const isSelected = selectedStep?.id === step.id;
                    // Gentle alternating zig-zag offsets like Duolingo
                    const offsetClass =
                      idx % 4 === 1
                        ? "sm:translate-x-16"
                        : idx % 4 === 3
                          ? "sm:-translate-x-16"
                          : "";

                    return (
                      <div
                        key={step.id}
                        className={`relative z-10 flex items-center gap-3 transition-transform ${offsetClass}`}
                      >
                        {/* Doo peeks cheerfully right beside the active mission node! */}
                        {isNext && (
                          <div className="hidden sm:block sm:absolute sm:-left-24 sm:top-1/2 sm:-translate-y-1/2">
                            <StudyMascot pose="cheer" size={78} />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => setSelectedStepId(step.id)}
                          aria-pressed={isSelected}
                          className={`group relative flex h-[74px] w-[74px] shrink-0 items-center justify-center rounded-full border-4 text-[18px] font-extrabold shadow-md transition duration-200 hover:scale-105 ${
                            done
                              ? "border-[#1B8456] bg-[#22A06B] text-white"
                              : isNext
                                ? "border-[#DF8B1A] bg-[#F4B44E] text-[#141517] ring-4 ring-[#FCE8BE]"
                                : isSelected
                                  ? "border-[#141517] bg-[#FAF8F4] text-[#141517]"
                                  : "border-[#DDD6C6] bg-[#FAF8F4] text-[#555961] hover:border-[#DF9E32]"
                          }`}
                        >
                          {isNext && (
                            <span className="absolute -top-3 rounded-full bg-[#141517] px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-[#F8D072] shadow-xs">
                              Next
                            </span>
                          )}
                          {done ? <Check className="h-7 w-7 stroke-[3]" /> : idx + 1}
                        </button>

                        <button
                          type="button"
                          onClick={() => setSelectedStepId(step.id)}
                          className={`max-w-[210px] rounded-2xl border px-3.5 py-2 text-left transition ${
                            isSelected
                              ? "border-[#DF9E32] bg-[#FDF6E6] shadow-xs"
                              : "border-black/[0.06] bg-white hover:bg-[#FAF8F4]"
                          }`}
                        >
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                            {step.phase} · +{step.xp} XP
                          </p>
                          <p className="text-[12.5px] font-bold leading-snug text-[#141517]">
                            {step.title}
                          </p>
                        </button>
                      </div>
                    );
                  })}

                  {/* Finish Trophy Node */}
                  <div className="relative z-10 mt-2 flex flex-col items-center text-center">
                    <div
                      className={`flex h-16 w-16 items-center justify-center rounded-full border-4 shadow-sm ${
                        allDone
                          ? "border-[#C98216] bg-[#F4B44E] text-[#141517]"
                          : "border-[#DDD6C6] bg-[#F3EFE6] text-[#8E929B]"
                      }`}
                    >
                      <Trophy className="h-7 w-7" />
                    </div>
                    <p className="mt-2 text-[12px] font-extrabold text-[#141517]">
                      {allDone ? "Path Mastered! +200 XP" : "Mastery Finish Line"}
                    </p>
                  </div>
                </div>
              </section>

              {/* Sticky Selected Step Action Card */}
              {selectedStep && (
                <aside className="rounded-[26px] border border-[#E6C584]/55 bg-white p-5 shadow-sm lg:sticky lg:top-24">
                  <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#14161D]">
                    <img
                      src={`https://i.ytimg.com/vi/${selectedStep.videoId}/mqdefault.jpg`}
                      alt={selectedStep.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-black/75 px-2.5 py-0.5 text-[10.5px] font-bold text-[#F8D072]">
                      {selectedStep.phase}
                    </span>
                    <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/75 px-2 py-0.5 text-[10.5px] font-semibold text-white">
                      +{selectedStep.xp} XP
                    </span>
                  </div>

                  <h2 className="mt-4 text-[19px] font-extrabold leading-snug text-[#141517]">
                    {selectedStep.title}
                  </h2>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#52565E]">
                    {selectedStep.why}
                  </p>

                  <div className="mt-3 flex items-center gap-3 text-[12px] font-semibold text-[#666A73]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#C98216]" />~{selectedStep.estMinutes}{" "}
                      min
                    </span>
                  </div>

                  <div className="mt-5 flex flex-col gap-2">
                    <Link
                      href={`/study?track=${encodeURIComponent(selectedStep.track)}&v=${encodeURIComponent(selectedStep.videoId)}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-3 text-[13.5px] font-bold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#2A2C31]"
                    >
                      <Play className="h-3.5 w-3.5 fill-white" />
                      Open in Study Room
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => handleToggleDone(selectedStep.id)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full border px-5 py-2.5 text-[12.5px] font-bold transition ${
                        saved && plan.saved.completedStepIds.includes(selectedStep.id)
                          ? "border-emerald-300 bg-[#E7F4EA] text-[#1E6A31] hover:bg-[#D5EFE0]"
                          : "border-black/[0.12] bg-[#FAF8F4] text-[#141517] hover:bg-[#F3EFE6]"
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {plan.saved.completedStepIds.includes(selectedStep.id)
                        ? "Completed! (Click to undo)"
                        : `Mark Complete (+${selectedStep.xp} XP)`}
                    </button>
                  </div>
                </aside>
              )}
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
