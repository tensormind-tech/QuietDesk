"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Atom,
  BadgeCheck,
  BrainCircuit,
  Check,
  Clock,
  Code2,
  Cpu,
  Globe,
  GraduationCap,
  Lightbulb,
  Loader2,
  MoreHorizontal,
  Pencil,
  Play,
  Rocket,
  ShieldCheck,
  Sigma,
  Sprout,
  Star,
} from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { GoogleIcon } from "@/components/GoogleIcon";
import { StudyMascot, type MascotPose } from "@/components/StudyMascot";
import { formatAuthError, useAuth } from "@/components/AuthProvider";
import {
  readLocalOnboardingPrefs,
  saveOnboardingPrefs,
  type SkillLevel,
} from "@/lib/firebase";
import { getPersonalizedFeed, getTopicLabel } from "@/lib/catalog";

function PythonMark({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
      <path
        d="M17.9 4c-6.8 0-6.4 3-6.4 3v3.1h6.5v1H8.9S4 10.6 4 17.5s4.3 6.7 4.3 6.7h2.6v-3.2s-.1-4.3 4.2-4.3h7.3s4.1.1 4.1-4V8s.6-4-7.1-4h-1.5zm-3.6 2.3a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4z"
        fill={active ? "#4B8BBE" : "#3776AB"}
      />
      <path
        d="M18.1 32c6.8 0 6.4-3 6.4-3v-3.1H18v-1h9.1S32 25.4 32 18.5s-4.3-6.7-4.3-6.7h-2.6V15s.1 4.3-4.2 4.3h-7.3s-4.1-.1-4.1 4V28s-.6 4 7.1 4h1.5zm3.6-2.3a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4z"
        fill={active ? "#FFD43B" : "#E6B422"}
      />
    </svg>
  );
}

function IntegralMark({ className }: { className?: string }) {
  return (
    <span className={`font-serif text-[26px] leading-none font-medium italic ${className ?? ""}`}>
      ∫
    </span>
  );
}

const TOPIC_OPTIONS = [
  { id: "python", label: "Python", icon: "python" },
  { id: "dsa", label: "DSA", icon: "code" },
  { id: "math", label: "Math", icon: "sigma" },
  { id: "webdev", label: "Web Development", icon: "globe" },
  { id: "physics", label: "Physics", icon: "atom" },
  { id: "calculus", label: "Calculus", icon: "integral" },
  { id: "ml", label: "Machine Learning", icon: "brain" },
  { id: "arch", label: "Computer Architecture", icon: "cpu" },
  { id: "other", label: "Other", icon: "other" },
] as const;

const LEVEL_OPTIONS: {
  id: SkillLevel;
  title: string;
  desc: string;
  icon: typeof Sprout;
  iconColor: string;
}[] = [
  {
    id: "beginner",
    title: "Beginner",
    desc: "I'm just getting started",
    icon: Sprout,
    iconColor: "text-[#63A33A]",
  },
  {
    id: "intermediate",
    title: "Intermediate",
    desc: "I know the basics",
    icon: GraduationCap,
    iconColor: "text-[#25282E]",
  },
  {
    id: "advanced",
    title: "Advanced",
    desc: "I want to go deeper",
    icon: Star,
    iconColor: "text-[#E7A227] fill-[#F4C25B]",
  },
];

const DAILY_GOALS = [
  { minutes: 15, label: "15 min", note: "Light" },
  { minutes: 30, label: "30 min", note: "Steady" },
  { minutes: 45, label: "45 min", note: "Deep" },
  { minutes: 60, label: "60 min", note: "Intensive" },
];

function renderTopicIcon(icon: string, selected: boolean) {
  const cls = `h-6 w-6 stroke-[1.85] ${selected ? "text-white" : "text-[#262930]"}`;
  switch (icon) {
    case "python":
      return <PythonMark active={selected} />;
    case "code":
      return <Code2 className={cls} />;
    case "sigma":
      return <Sigma className={cls} />;
    case "globe":
      return <Globe className={cls} />;
    case "atom":
      return <Atom className={cls} />;
    case "integral":
      return <IntegralMark className={selected ? "text-white" : "text-[#262930]"} />;
    case "brain":
      return <BrainCircuit className={cls} />;
    case "cpu":
      return <Cpu className={cls} />;
    default:
      return <MoreHorizontal className={cls} />;
  }
}

export default function OnboardingPage() {
  const router = useRouter();
  const { user, signInWithGoogle } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedTopics, setSelectedTopics] = useState<string[]>(["python"]);
  const [level, setLevel] = useState<SkillLevel>("beginner");
  const [dailyGoal, setDailyGoal] = useState<number>(30);
  const [saving, setSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const saved = readLocalOnboardingPrefs();
    if (saved && saved.topics.length > 0) {
      setSelectedTopics(saved.topics);
      setLevel(saved.level);
      if (saved.dailyGoalMinutes) setDailyGoal(saved.dailyGoalMinutes);
    }
  }, []);

  const toggleTopic = (id: string) => {
    setSelectedTopics((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const recommendations = useMemo(
    () => getPersonalizedFeed(selectedTopics, level).slice(0, 3),
    [selectedTopics, level]
  );

  const mascotContent = useMemo((): { pose: MascotPose; heading: string; message: string } => {
    if (step === 1) {
      const topicMsg =
        selectedTopics.length === 1 && selectedTopics[0] === "python"
          ? "Python is an awesome start! Pick more topics anytime."
          : selectedTopics.length >= 3
            ? `Nice mix (${selectedTopics.length} topics)! I'll balance them neatly in your feed.`
            : `Got it — ${selectedTopics.map(getTopicLabel).join(" & ")}. Add any others you're curious about!`;
      return { pose: "wave", heading: "Hi, I'm Doo!", message: topicMsg };
    }
    if (step === 2) {
      return {
        pose: "study",
        heading: "Finding your pace",
        message:
          dailyGoal <= 15
            ? "15 calm minutes a day beats burnout every single time."
            : dailyGoal >= 60
              ? "Deep focus mode! I'll remind you to pause & summarize every 20 mins."
              : `${dailyGoal} distraction-free minutes a day builds real mastery fast.`,
      };
    }
    if (step === 3) {
      return {
        pose: "celebrate",
        heading: "Your desk is ready!",
        message:
          "I picked your top YouTube lessons with zero rabbit holes. Ready to save this setup?",
      };
    }
    return {
      pose: "key",
      heading: user ? "You're signed in!" : "Save your QuietDesk",
      message: user
        ? `All set, ${(user.displayName || "friend").split(" ")[0]}! Your tracks and bookmarks stay synced.`
        : "Sign in with Google so I remember your tracks, bookmarks, and notes anywhere.",
    };
  }, [step, selectedTopics, dailyGoal, user]);

  const persistAndNavigate = async (uid: string | null, destination = "/feed") => {
    setSaving(true);
    await saveOnboardingPrefs(uid, {
      topics: selectedTopics,
      level,
      dailyGoalMinutes: dailyGoal,
      completedAt: new Date().toISOString(),
    });
    setSaving(false);
    router.push(destination);
  };

  const handleStep3Next = async () => {
    if (user) {
      await persistAndNavigate(user.uid, "/feed");
    } else {
      await saveOnboardingPrefs(null, {
        topics: selectedTopics,
        level,
        dailyGoalMinutes: dailyGoal,
        completedAt: new Date().toISOString(),
      });
      setStep(4);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      const signedIn = await signInWithGoogle();
      await persistAndNavigate(signedIn.uid, "/feed");
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-clip bg-[#FAF8F4] px-4 py-6 text-[#141517] sm:px-6 sm:py-10">
      {/* Subtle misty mountain horizon across bottom */}
      <img
        src="/images/onboarding-mountains.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-56 w-full object-cover object-bottom opacity-65 mix-blend-multiply sm:h-72"
      />
      <div
        className="pointer-events-none fixed -top-24 -left-24 h-80 w-80 rounded-full bg-[#FCE8BE]/45 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed top-1/4 -right-28 h-96 w-96 rounded-full bg-[#FBE5BC]/35 blur-3xl"
        aria-hidden="true"
      />

      {/* Responsive Split Onboarding Card (single column on mobile, serene 2-column studio on desktop) */}
      <div className="relative z-10 grid w-full max-w-[500px] grid-cols-1 overflow-hidden rounded-[32px] border border-black/[0.06] bg-[#FCFBF8]/96 shadow-[0_26px_70px_-28px_rgba(24,22,18,0.2)] backdrop-blur-md lg:max-w-[940px] lg:grid-cols-[330px_minmax(0,1fr)]">
        {/* ===== LEFT MASCOT GUIDE PANEL (Desktop) ===== */}
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-black/[0.06] bg-gradient-to-b from-[#FDF5E3] via-[#FBF4E5] to-[#F5EFE3] p-8 lg:flex">
          <img
            src="/images/onboarding-mountains.jpg"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 w-full object-cover object-bottom opacity-45 mix-blend-multiply"
          />

          <div className="relative z-10">
            <Link href="/" className="inline-flex items-center gap-2 text-[#141517]">
              <LotusLogo className="h-6 w-8" />
              <span className="text-[19px] font-bold tracking-[-0.02em]">QuietDesk</span>
            </Link>
          </div>

          <div className="relative z-10 my-auto flex flex-col items-center py-6 text-center">
            <StudyMascot pose={mascotContent.pose} size={172} />

            {/* Speech Bubble */}
            <div className="relative mt-4 w-full rounded-[22px] border border-[#E6C584]/50 bg-white/92 p-4 shadow-[0_10px_26px_-18px_rgba(20,21,23,0.3)]">
              <span
                className="absolute -top-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-t border-l border-[#E6C584]/50 bg-white"
                aria-hidden="true"
              />
              <p className="text-[13px] font-extrabold text-[#141517]">{mascotContent.heading}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-[#52565E]">
                {mascotContent.message}
              </p>
            </div>
          </div>

          {/* Live Study Plan Summary Chips */}
          <div className="relative z-10 space-y-2 rounded-2xl border border-black/[0.05] bg-white/75 p-3.5 text-[11.5px] backdrop-blur-xs">
            <p className="font-bold uppercase tracking-wider text-[#8C6A2A]">Your plan so far</p>
            <div className="flex flex-wrap gap-1.5">
              {selectedTopics.slice(0, 4).map((t) => (
                <span
                  key={t}
                  className="rounded-full bg-[#FCE8BE] px-2.5 py-0.5 font-semibold text-[#422E0B]"
                >
                  {getTopicLabel(t)}
                </span>
              ))}
              {selectedTopics.length > 4 && (
                <span className="rounded-full bg-[#EFECE5] px-2 py-0.5 font-semibold text-[#575B63]">
                  +{selectedTopics.length - 4}
                </span>
              )}
            </div>
            <p className="text-[#595D66]">
              Level: <strong className="capitalize text-[#141517]">{level}</strong> · Goal:{" "}
              <strong className="text-[#141517]">{dailyGoal} min/day</strong>
            </p>
          </div>
        </aside>

        {/* ===== RIGHT INTERACTIVE PANEL ===== */}
        <div className="flex flex-col">
          {/* Top Bar */}
          <div className="flex items-center justify-between px-6 pt-6 pb-2 sm:px-8 sm:pt-7">
            <Link
              href="/"
              className="flex items-center gap-2 text-[#141517] transition hover:opacity-80 lg:invisible"
            >
              <LotusLogo className="h-6 w-8" />
              <span className="text-[18px] font-bold tracking-[-0.02em]">QuietDesk</span>
            </Link>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => persistAndNavigate(user?.uid ?? null, "/feed")}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-[#52565E] transition hover:text-[#141517]"
              >
                Skip
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : (
              <span className="text-[12px] font-semibold text-[#9E7020]">Final step</span>
            )}
          </div>

          {/* 4-Step Progress Stepper */}
          <div className="px-8 pt-2 pb-3 sm:px-10" aria-label={`Onboarding step ${step} of 4`}>
            <div className="flex items-center">
              {([1, 2, 3, 4] as const).map((num, idx) => {
                const completed = step > num;
                const active = step === num;
                return (
                  <React.Fragment key={num}>
                    <button
                      type="button"
                      onClick={() => num < step && setStep(num)}
                      disabled={num > step}
                      aria-label={`Step ${num}`}
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold transition ${
                        completed || active
                          ? "bg-[#141517] text-white shadow-xs"
                          : "bg-[#EAE6DE] text-[#5B5F68]"
                      }`}
                    >
                      {completed ? <Check className="h-3.5 w-3.5 stroke-[2.6]" /> : num}
                    </button>
                    {idx < 3 && (
                      <div className="mx-1.5 h-[2px] flex-1 overflow-hidden rounded-full bg-[#E6E2DA]">
                        <div
                          className={`h-full bg-[#141517] transition-all duration-300 ${
                            step > num ? "w-full" : "w-0"
                          }`}
                        />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </div>

          {/* Compact Mobile Mascot Strip */}
          <div className="mx-6 mb-3 flex items-center gap-3 rounded-2xl border border-[#E6C584]/40 bg-[#FDF5E3]/90 px-3 py-2 sm:mx-8 lg:hidden">
            <StudyMascot pose={mascotContent.pose} size={56} className="shrink-0" />
            <div className="min-w-0">
              <p className="text-[12px] font-extrabold text-[#141517]">{mascotContent.heading}</p>
              <p className="text-[11.5px] leading-snug text-[#52565E]">{mascotContent.message}</p>
            </div>
          </div>

          {/* Step Body */}
          <div className="flex flex-1 flex-col px-6 pt-2 pb-7 sm:px-8 sm:pb-8">
            {/* ===== STEP 1: TOPICS ===== */}
            {step === 1 && (
              <div className="qd-fade-up flex flex-1 flex-col">
                <h1 className="text-[30px] font-extrabold leading-[1.08] tracking-[-0.032em] text-[#141517] sm:text-[34px]">
                  What do you want to <span className="text-[#D79225]">learn?</span>
                </h1>
                <p className="mt-2 text-[14px] leading-relaxed text-[#4C5058]">
                  Pick one or more topics — we&apos;ll curate the best distraction-free YouTube
                  lessons for you.
                </p>

                <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
                  {TOPIC_OPTIONS.map((topic) => {
                    const selected = selectedTopics.includes(topic.id);
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        onClick={() => toggleTopic(topic.id)}
                        aria-pressed={selected}
                        className={`relative flex aspect-square flex-col items-center justify-center gap-2 rounded-[18px] border px-2 py-3 text-center transition duration-150 ${
                          selected
                            ? "border-[#141517] bg-[#141517] text-white shadow-[0_12px_24px_-12px_rgba(20,21,23,0.5)]"
                            : "border-black/[0.06] bg-white text-[#1E2025] shadow-xs hover:-translate-y-0.5 hover:border-[#E5B869]"
                        }`}
                      >
                        {selected && (
                          <span
                            className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-white text-[#141517] shadow-xs"
                            aria-hidden="true"
                          >
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        )}
                        {renderTopicIcon(topic.icon, selected)}
                        <span className="text-[11.5px] font-semibold leading-tight sm:text-[12px]">
                          {topic.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#E5C992]/40 bg-[#F7F1E5] px-4 py-2.5 text-[12.5px] text-[#46423B]">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FDE7B8] text-[#C27B12]">
                    <Lightbulb className="h-3.5 w-3.5" />
                  </span>
                  <span>Don&apos;t worry! You can change your topics anytime.</span>
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-7 py-3.5 text-[14.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(20,21,23,0.75)] transition hover:-translate-y-0.5 hover:bg-[#27292F] sm:w-auto sm:min-w-[200px]"
                  >
                    Continue
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ===== STEP 2: SKILL LEVEL & DAILY GOAL ===== */}
            {step === 2 && (
              <div className="qd-fade-up flex flex-1 flex-col">
                <h1 className="text-[30px] font-extrabold leading-[1.08] tracking-[-0.032em] text-[#141517] sm:text-[34px]">
                  What&apos;s your <span className="text-[#D79225]">level?</span>
                </h1>
                <p className="mt-2 text-[14px] text-[#4C5058]">
                  This helps Doo match videos and pacing to where you are right now.
                </p>

                <div className="mt-5 space-y-2.5" role="radiogroup" aria-label="Skill level">
                  {LEVEL_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = level === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setLevel(opt.id)}
                        className={`flex w-full items-center gap-3.5 rounded-[18px] border px-4 py-3.5 text-left transition ${
                          active
                            ? "border-[#E3A947] bg-[#FDF1D4] shadow-xs"
                            : "border-black/[0.06] bg-white hover:border-[#E7C88B]"
                        }`}
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/85 shadow-xs">
                          <Icon className={`h-5 w-5 ${opt.iconColor}`} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-bold text-[#141517]">
                            {opt.title}
                          </span>
                          <span className="block text-[12.5px] text-[#555961]">{opt.desc}</span>
                        </span>
                        <span
                          className={`flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? "border-[#141517] bg-[#141517] text-white"
                              : "border-black/15 bg-white"
                          }`}
                          aria-hidden="true"
                        >
                          {active && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Daily Study Goal */}
                <div className="mt-5">
                  <p className="mb-2 flex items-center gap-1.5 text-[12.5px] font-bold text-[#3C4048]">
                    <Clock className="h-3.5 w-3.5 text-[#C98216]" />
                    Daily focus goal
                  </p>
                  <div className="grid grid-cols-4 gap-2">
                    {DAILY_GOALS.map((g) => {
                      const active = dailyGoal === g.minutes;
                      return (
                        <button
                          key={g.minutes}
                          type="button"
                          onClick={() => setDailyGoal(g.minutes)}
                          aria-pressed={active}
                          className={`rounded-xl border px-2 py-2 text-center transition ${
                            active
                              ? "border-[#141517] bg-[#141517] text-white"
                              : "border-black/[0.08] bg-white text-[#2E3036] hover:border-[#E5B869]"
                          }`}
                        >
                          <span className="block text-[12.5px] font-bold">{g.label}</span>
                          <span
                            className={`block text-[10px] ${
                              active ? "text-white/75" : "text-[#7A7E87]"
                            }`}
                          >
                            {g.note}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Serene Sailboat Card */}
                <div className="relative mt-4 overflow-hidden rounded-[18px] border border-black/[0.05]">
                  <img
                    src="/images/onboarding-sailboat.jpg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[50%_72%]"
                  />
                  <div className="relative z-10 flex items-center gap-3 px-4 pt-3.5 pb-9">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/85 text-[#C96B3A] shadow-xs">
                      <Rocket className="h-3.5 w-3.5" />
                    </span>
                    <div className="text-[12.5px]">
                      <strong className="text-[#141517]">No worries!</strong>{" "}
                      <span className="text-[#3F434B]">
                        You can always explore other tracks later.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-4 py-3 text-[13.5px] font-semibold text-[#3C4048] transition hover:bg-[#F3F0E8]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#141517] px-6 py-3.5 text-[14.5px] font-semibold text-white shadow-sm transition hover:bg-[#27292F] sm:flex-none sm:min-w-[200px]"
                  >
                    See My Recommendations
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* ===== STEP 3: PERSONALIZED RECOMMENDATIONS PREVIEW ===== */}
            {step === 3 && (
              <div className="qd-fade-up flex flex-1 flex-col">
                <div className="flex items-center gap-3">
                  <img
                    src="/images/onboarding-confetti.jpg"
                    alt=""
                    aria-hidden="true"
                    className="h-14 w-14 shrink-0 object-contain mix-blend-multiply"
                  />
                  <div>
                    <h1 className="text-[28px] font-extrabold tracking-[-0.03em] text-[#141517] sm:text-[32px]">
                      You&apos;re all set!
                    </h1>
                    <p className="text-[13.5px] text-[#4C5058]">
                      Here are your personalized picks for{" "}
                      <strong className="capitalize text-[#141517]">{level}</strong> · {dailyGoal}{" "}
                      min/day.
                    </p>
                  </div>
                </div>

                <div className="mt-5 rounded-[22px] border border-black/[0.06] bg-white/95 p-3.5 shadow-xs">
                  <div className="mb-3 flex items-center justify-between px-1">
                    <span className="flex items-center gap-1.5 text-[13.5px] font-bold text-[#141517]">
                      <Star className="h-4 w-4 fill-[#F4C25B] text-[#E39D24]" />
                      Recommended for You
                    </span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#5A5E66] hover:text-[#141517]"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {recommendations.map((course) => (
                      <div
                        key={course.id}
                        className="flex items-center gap-3 rounded-2xl border border-black/[0.05] bg-[#FAF9F6] p-2.5"
                      >
                        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-xl bg-[#14161D]">
                          <img
                            src={`https://i.ytimg.com/vi/${course.videoId}/mqdefault.jpg`}
                            alt={course.title}
                            className="h-full w-full object-cover"
                          />
                          <span className="absolute right-1 bottom-1 rounded bg-black/80 px-1.5 py-0.5 text-[9.5px] font-semibold tabular-nums text-white">
                            {course.duration}
                          </span>
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-[12.5px] font-bold leading-snug text-[#141517]">
                            {course.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#5A5E66]">
                              {course.channel}
                              <BadgeCheck className="h-3 w-3 text-[#4B79C8]" />
                            </span>
                            <span className="rounded-full bg-[#E3F3E6] px-1.5 py-0.5 text-[10px] font-bold text-[#256D35]">
                              {course.match}% match
                            </span>
                          </div>
                        </div>
                        <Play className="h-4 w-4 shrink-0 fill-[#141517] text-[#141517] opacity-70" />
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mt-4 text-center text-[12.5px] italic text-[#5B5F68]">
                  — &ldquo;Small steps. Big progress.&rdquo; —
                </p>

                <div className="mt-5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-4 py-3 text-[13.5px] font-semibold text-[#3C4048] hover:bg-[#F3F0E8]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleStep3Next}
                    className="flex flex-1 items-center justify-between gap-3 rounded-full border border-[#E5AE4E]/50 bg-gradient-to-r from-[#FCE6B6] to-[#F9DAA0] px-5 py-3 text-[#141517] shadow-[0_12px_24px_-14px_rgba(217,152,46,0.55)] transition hover:-translate-y-0.5 disabled:opacity-70"
                  >
                    <span className="text-[14.5px] font-bold">
                      {saving
                        ? "Saving..."
                        : user
                          ? "Open My Personalized Feed"
                          : "Save & Continue"}
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#141517] text-white">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>
              </div>
            )}

            {/* ===== STEP 4: POST-ONBOARDING LOGIN PROMPT ===== */}
            {step === 4 && (
              <div className="qd-fade-up flex flex-1 flex-col items-center justify-center py-2 text-center">
                <span className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold text-[#47310B]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#C98216]" />
                  One last step
                </span>
                <h1 className="mt-3 text-[29px] font-extrabold leading-[1.1] tracking-[-0.03em] text-[#141517] sm:text-[34px]">
                  Save your <span className="text-[#D79225]">QuietDesk</span>
                </h1>
                <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-[#4C5058]">
                  Sign in with Google to keep your{" "}
                  <strong className="text-[#141517]">{selectedTopics.length} topics</strong>,{" "}
                  <strong className="capitalize text-[#141517]">{level}</strong> level, bookmarks,
                  and study history synced everywhere.
                </p>

                <div className="mt-6 w-full max-w-sm space-y-3">
                  <button
                    type="button"
                    disabled={signingIn || saving}
                    onClick={handleGoogleLogin}
                    className="flex w-full items-center justify-center gap-2.5 rounded-full bg-[#141517] px-6 py-3.5 text-[14.5px] font-semibold text-white shadow-[0_12px_28px_-14px_rgba(20,21,23,0.75)] transition hover:-translate-y-0.5 hover:bg-[#27292F] disabled:opacity-60"
                  >
                    {signingIn || saving ? (
                      <Loader2 className="h-4.5 w-4.5 animate-spin" />
                    ) : (
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
                        <GoogleIcon className="h-3.5 w-3.5" />
                      </span>
                    )}
                    Continue with Google
                  </button>

                  <Link
                    href="/login"
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-black/[0.12] bg-white px-6 py-3 text-[14px] font-semibold text-[#141517] transition hover:bg-[#F5F2EB]"
                  >
                    Sign in with Email instead
                  </Link>

                  {authError && (
                    <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-left text-[12px] font-medium text-red-700">
                      {authError}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => persistAndNavigate(null, "/feed")}
                    className="mt-1 inline-flex w-full items-center justify-center gap-1 py-2 text-[13px] font-semibold text-[#5C6069] transition hover:text-[#141517]"
                  >
                    Skip for now — open my feed
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-5 flex items-center justify-center gap-3 text-[11.5px] text-[#7A7E87]">
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="inline-flex items-center gap-1 font-medium hover:text-[#141517]"
                  >
                    <ArrowLeft className="h-3 w-3" />
                    Back to recommendations
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
