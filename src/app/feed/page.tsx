"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Bookmark,
  Clock,
  Compass,
  Loader2,
  LogOut,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { GoogleIcon } from "@/components/GoogleIcon";
import { CourseSeriesCard } from "@/components/CourseSeriesCard";
import { SiteFooter } from "@/components/SiteFooter";
import { StudyMascot } from "@/components/StudyMascot";
import { StudyProgressCard } from "@/components/StudyProgressCard";
import { formatAuthError, useAuth } from "@/components/AuthProvider";
import { extractYouTubeId } from "@/components/QuietDeskDialogs";
import {
  fetchUserFeedState,
  toggleSavedVideo,
  type OnboardingPrefs,
  type RecentVideoItem,
  type SkillLevel,
} from "@/lib/firebase";
import {
  fetchCloudStudyData,
  getStudySnapshot,
  readLocalStudyData,
  type StudyTrackerData,
} from "@/lib/studyTracker";
import {
  getGlobalReviewLessons,
  type GlobalReviewLesson,
} from "@/lib/diagnosticEngine";
import {
  hydrateRoadmapPlan,
  readSavedRoadmap,
  type ActiveRoadmapPlan,
} from "@/lib/roadmapEngine";
import {
  COURSE_SERIES,
  SERIES_TOPICS,
  TOPIC_LIST,
  getPersonalizedFeed,
  getPlaylistCourses,
  getTopicLabel,
} from "@/lib/catalog";

const LEVEL_LABEL: Record<SkillLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export default function FeedPage() {
  const router = useRouter();
  const { user, loading: authLoading, signInWithGoogle, signOutUser } = useAuth();

  const [prefs, setPrefs] = useState<OnboardingPrefs | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [recent, setRecent] = useState<RecentVideoItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [showAllTopics, setShowAllTopics] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [guestMode, setGuestMode] = useState(false);
  const [signInError, setSignInError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [feedLoading, setFeedLoading] = useState(true);
  const [tipIndex, setTipIndex] = useState(0);
  const [studyData, setStudyData] = useState<StudyTrackerData>({ days: {}, bestStreak: 0 });
  const [reviewLessons, setReviewLessons] = useState<GlobalReviewLesson[]>([]);
  const [cs50Visited, setCs50Visited] = useState<string[]>([]);
  const [roadmapPlan, setRoadmapPlan] = useState<ActiveRoadmapPlan | null>(null);

  useEffect(() => {
    try {
      const legacy = localStorage.getItem("quietdesk-cs50-visited-v1");
      const current = localStorage.getItem("quietdesk-series-visited-v1");
      const merged = Array.from(
        new Set([
          ...(legacy ? (JSON.parse(legacy) as string[]) : []),
          ...(current ? (JSON.parse(current) as string[]) : []),
        ])
      );
      setCs50Visited(merged);
      const rm = readSavedRoadmap();
      if (rm) setRoadmapPlan(hydrateRoadmapPlan(rm));
    } catch {}
  }, []);

  useEffect(() => {
    let active = true;
    setFeedLoading(true);
    setStudyData(readLocalStudyData());
    setReviewLessons(getGlobalReviewLessons());
    Promise.all([
      fetchUserFeedState(user?.uid ?? null),
      fetchCloudStudyData(user?.uid ?? null),
    ]).then(([state, tracker]) => {
      if (!active) return;
      setPrefs(state.prefs);
      setSavedIds(state.savedVideoIds);
      setRecent(state.recentVideos);
      setStudyData(tracker);
      setFeedLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const userTopics = prefs?.topics?.length ? prefs.topics : ["python", "dsa", "calculus"];
  const userLevel: SkillLevel = prefs?.level ?? "beginner";
  const studySnapshot = useMemo(
    () => getStudySnapshot(prefs?.dailyGoalMinutes ?? 30, studyData),
    [prefs?.dailyGoalMinutes, studyData]
  );

  const seriesTotalLectures = useMemo(
    () =>
      COURSE_SERIES.reduce(
        (sum, s) => sum + getPlaylistCourses(s.track).length,
        0
      ),
    []
  );
  const seriesVisitedMerged = useMemo(
    () =>
      Array.from(
        new Set([
          ...cs50Visited,
          ...recent
            .filter((r) => SERIES_TOPICS.has(r.track))
            .map((r) => r.videoId),
        ])
      ),
    [cs50Visited, recent]
  );

  const visibleCourses = useMemo(() => {
    const base = getPersonalizedFeed(
      userTopics,
      userLevel,
      activeFilter === "all" || activeFilter === "saved" || activeFilter === "cs50_all"
        ? "all"
        : activeFilter
    );
    // Keep all 4 structured CS50 courses bundled in Structured Courses shelf instead of flooding the feed grid
    const grouped =
      activeFilter === "saved" || SERIES_TOPICS.has(activeFilter)
        ? base
        : base.filter((c) => !SERIES_TOPICS.has(c.topic));
    const savedFiltered =
      activeFilter === "saved"
        ? grouped.filter((c) => savedIds.includes(c.videoId))
        : grouped;
    const q = searchQuery.trim().toLowerCase();
    if (!q || extractYouTubeId(q)) return savedFiltered;
    // Allow direct searching across all CS50 lectures when typing in search box
    const searchPool =
      activeFilter === "all" ? base : savedFiltered;
    return searchPool.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.channel.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        getTopicLabel(c.topic).toLowerCase().includes(q)
    );
  }, [userTopics, userLevel, activeFilter, savedIds, searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ytId = extractYouTubeId(searchQuery);
    if (ytId) {
      router.push(`/study?v=${encodeURIComponent(ytId)}`);
    }
  };

  const handleBookmark = async (e: React.MouseEvent, videoId: string) => {
    e.preventDefault();
    e.stopPropagation();
    const next = await toggleSavedVideo(user?.uid ?? null, videoId, savedIds);
    setSavedIds(next);
  };

  const handleGoogleSignIn = async () => {
    setSignInError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setSignInError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const firstName = user?.displayName
    ? user.displayName.split(" ")[0]
    : user?.email
      ? user.email.split("@")[0]
      : "Learner";

  const topicChips = showAllTopics
    ? TOPIC_LIST
    : TOPIC_LIST.filter((t) => userTopics.includes(t.id));

  const showAuthGate = !authLoading && !user && !guestMode;

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#141517]">
      {/* Top Logged-in Workspace Header */}
      <header className="sticky top-0 z-30 border-b border-black/[0.06] bg-[#FAF8F4]/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1240px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-8">
          <Link
            href="/"
            className="flex items-center gap-2 text-[#141517] transition hover:opacity-80"
          >
            <LotusLogo className="h-6 w-8" />
            <span className="text-[19px] font-bold tracking-[-0.02em]">QuietDesk</span>
          </Link>

          {/* Search or Paste YouTube URL */}
          <form
            onSubmit={handleSearchSubmit}
            className="order-3 flex w-full items-center gap-2 rounded-full border border-black/[0.09] bg-white px-4 py-2 shadow-2xs transition focus-within:border-[#DF9E32] focus-within:ring-2 focus-within:ring-[#FCE8BE] md:order-2 md:max-w-md md:flex-1"
          >
            <Search className="h-4 w-4 shrink-0 text-[#7F838C]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search your feed or paste a YouTube URL..."
              aria-label="Search your feed or paste a YouTube URL"
              className="w-full min-w-0 bg-transparent text-[13.5px] text-[#141517] placeholder:text-[#8A8E97] focus:outline-none"
            />
            {extractYouTubeId(searchQuery) && (
              <button
                type="submit"
                className="shrink-0 rounded-full bg-[#141517] px-3 py-1 text-[11px] font-semibold text-white"
              >
                Open
              </button>
            )}
          </form>

          {/* Right Actions */}
          <div className="order-2 flex items-center gap-2.5 md:order-3">
            <Link
              href="/focus"
              className="hidden items-center gap-1.5 rounded-full border border-[#DF9E32]/40 bg-[#FAF6EE] px-3.5 py-2 text-[12.5px] font-semibold text-[#4A340E] transition hover:bg-[#FCE8BE] sm:inline-flex"
            >
              <Clock className="h-3.5 w-3.5 text-[#B98524]" />
              Focus
            </Link>
            <Link
              href="/roadmap"
              className="hidden items-center gap-1.5 rounded-full border border-[#DF9E32]/45 bg-[#FDF5E3] px-3.5 py-2 text-[12.5px] font-bold text-[#4A340E] transition hover:bg-[#FCE8BE] sm:inline-flex"
            >
              <Compass className="h-3.5 w-3.5 text-[#C98216]" />
              Roadmap
            </Link>
            <Link
              href="/onboarding"
              className="hidden items-center gap-1.5 rounded-full border border-black/[0.09] bg-white px-3.5 py-2 text-[12.5px] font-semibold text-[#1E2025] transition hover:bg-[#F3EFE6] sm:inline-flex"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Edit Topics
            </Link>

            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-expanded={menuOpen}
                  aria-label="Account menu"
                  className="flex items-center gap-2 rounded-full border border-black/[0.08] bg-white py-1 pl-1 pr-3 text-[13px] font-semibold text-[#141517] shadow-2xs transition hover:bg-[#F6F3EC]"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-7 w-7 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FCE8BE] text-xs font-bold text-[#3D2C0F]">
                      {firstName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate sm:inline">{firstName}</span>
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-52 rounded-2xl border border-black/[0.08] bg-white p-2 shadow-xl">
                    <div className="border-b border-black/[0.06] px-3 py-2">
                      <p className="truncate text-[13px] font-bold text-[#141517]">
                        {user.displayName || firstName}
                      </p>
                      <p className="truncate text-[11px] text-[#666A73]">{user.email}</p>
                    </div>
                    <Link
                      href="/onboarding"
                      onClick={() => setMenuOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-[#2A2D34] hover:bg-[#FAF6EE]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      Customize Topics
                    </Link>
                    <Link
                      href="/study"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-[#2A2D34] hover:bg-[#FAF6EE]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Open Study Room
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        setMenuOpen(false);
                        await signOutUser();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-red-700 hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-2 rounded-full bg-[#141517] px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-[#2A2C31]"
              >
                <GoogleIcon className="h-3.5 w-3.5" />
                Sign in
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1240px] flex-1 px-4 py-8 sm:px-8">
        {showAuthGate ? (
          <section className="relative mx-auto my-6 max-w-lg overflow-hidden rounded-[30px] border border-black/[0.06] bg-white p-8 text-center shadow-[0_20px_50px_-24px_rgba(24,22,18,0.18)]">
            <img
              src="/images/onboarding-mountains.jpg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-32 w-full object-cover object-bottom opacity-45 mix-blend-multiply"
            />
            <div className="relative z-10">
              <span className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold text-[#47310B]">
                <Sparkles className="h-3.5 w-3.5 text-[#C98216]" />
                Personal Learning Feed
              </span>
              <h1 className="mt-4 text-[30px] font-extrabold tracking-[-0.03em] text-[#141517]">
                Sign in to unlock your feed
              </h1>
              <p className="mt-2 text-[14.5px] leading-relaxed text-[#52565E]">
                Continue with Google to sync your selected topics, skill level, saved lessons,
                and continue-watching history across devices.
              </p>

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="mt-6 flex w-full items-center justify-center gap-2.5 rounded-full border border-black/[0.12] bg-white px-5 py-3.5 text-[14.5px] font-semibold text-[#141517] shadow-sm transition hover:bg-[#F5F2EB] disabled:opacity-60"
              >
                {signingIn ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : (
                  <GoogleIcon className="h-4.5 w-4.5" />
                )}
                Continue with Google
              </button>

              {signInError && (
                <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-left text-[12px] font-medium text-red-700">
                  {signInError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-[13px]">
                <Link
                  href="/login"
                  className="font-semibold text-[#141517] underline decoration-[#E5AE4E] underline-offset-2"
                >
                  Use email &amp; password
                </Link>
                <span className="text-black/20">·</span>
                <button
                  type="button"
                  onClick={() => setGuestMode(true)}
                  className="font-medium text-[#5A5E66] transition hover:text-[#141517]"
                >
                  Preview as guest →
                </button>
              </div>
            </div>
          </section>
        ) : (
          <>
            {/* Welcome Header */}
            <section className="relative overflow-hidden rounded-[26px] border border-black/[0.05] bg-gradient-to-br from-[#FCFBF8] via-[#FAF6EE] to-[#F7EDD9] px-6 py-7 shadow-xs sm:px-8">
              <img
                src="/images/onboarding-mountains.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute right-0 bottom-0 h-full w-1/2 object-cover object-bottom opacity-35 mix-blend-multiply"
              />
              <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-semibold text-[#47310B]">
                      <Sparkles className="h-3 w-3 text-[#C98216]" />
                      {LEVEL_LABEL[userLevel]} Track
                    </span>
                    {!user && (
                      <span className="rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-[#5A5E66] ring-1 ring-black/[0.06]">
                        Guest preview
                      </span>
                    )}
                  </div>
                  <h1 className="mt-3 text-[28px] font-extrabold tracking-[-0.03em] text-[#141517] sm:text-[36px]">
                    Welcome back, {firstName}.
                  </h1>
                  <p className="mt-1 text-[14.5px] text-[#4C5058]">
                    Your quiet, distraction-free YouTube feed — tuned to{" "}
                    <span className="font-semibold text-[#141517]">
                      {userTopics.slice(0, 3).map(getTopicLabel).join(", ")}
                    </span>
                    {userTopics.length > 3 ? ` +${userTopics.length - 3} more` : ""}.
                  </p>
                </div>

                <Link
                  href="/onboarding"
                  className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#141517] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#2A2C31] sm:self-auto"
                >
                  Personalize Feed
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>

            {/* Daily Watch Goal Tracker + 7-Day Analytics + Doo Motivation */}
            <StudyProgressCard
              snapshot={studySnapshot}
              motivationVariant={tipIndex}
              onNextMotivation={() => setTipIndex((i) => i + 1)}
              ctaHref={
                recent.length > 0
                  ? `/study?track=${encodeURIComponent(recent[0].track)}&v=${encodeURIComponent(recent[0].videoId)}`
                  : visibleCourses.length > 0
                    ? `/study?track=${encodeURIComponent(visibleCourses[0].track)}&v=${encodeURIComponent(visibleCourses[0].videoId)}`
                    : "/study"
              }
              ctaLabel={recent.length > 0 ? "Keep watching" : "Start watching"}
            />

            {/* Doo Personal Roadmap Strip */}
            {activeFilter === "all" && !searchQuery.trim() && (
              <section
                aria-label="Personalized Learning Roadmap"
                className="mt-5 flex flex-col items-start justify-between gap-4 rounded-[24px] border border-[#E6C584]/55 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:px-5"
              >
                <div className="flex items-center gap-3.5">
                  {roadmapPlan && roadmapPlan.completedCount >= roadmapPlan.steps.length ? (
                    <StudyMascot pose="trophy" size={68} className="shrink-0" />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="qd-icon-well flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[#9A600C]"
                    >
                      <Compass className="h-6 w-6 stroke-[1.9]" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                      <Compass className="h-3 w-3 text-[#C98216]" />
                      {roadmapPlan ? "Your Active Roadmap" : "Doo Course Planner"}
                    </span>
                    <h2 className="mt-0.5 text-[16.5px] font-extrabold tracking-tight text-[#141517]">
                      {roadmapPlan
                        ? `${roadmapPlan.blueprint.label} · ${roadmapPlan.completedCount}/${roadmapPlan.steps.length} steps`
                        : "Not sure what to learn next? Ask Doo for a roadmap."}
                    </h2>
                    <p className="mt-0.5 text-[12.5px] text-[#575B63]">
                      {roadmapPlan
                        ? roadmapPlan.nextStepIdx < roadmapPlan.steps.length
                          ? `Next mission: ${roadmapPlan.steps[roadmapPlan.nextStepIdx].title} (+${roadmapPlan.steps[roadmapPlan.nextStepIdx].xp} XP)`
                          : "Path mastered! Pick a new goal to keep your streak going."
                        : "Tell Doo your goal & daily pace — get a Duolingo-style winding path with Harvard CS50 courses and daily quests."}
                    </p>
                  </div>
                </div>
                <Link
                  href="/roadmap"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#141517] px-5 py-2.5 text-[12.5px] font-bold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#2A2C31]"
                >
                  {roadmapPlan ? "Continue Path" : "Plan My Roadmap"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </section>
            )}

            {/* Diagnosed Weak Spots (Understand & Diagnose loop) */}
            {reviewLessons.length > 0 && activeFilter === "all" && !searchQuery.trim() && (
              <section
                aria-labelledby="review-heading"
                className="mt-6 rounded-[22px] border border-red-200/70 bg-gradient-to-r from-[#FFF7F5] to-[#FAF8F4] p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-red-700">
                      Diagnosed Knowledge Gaps
                    </p>
                    <h2
                      id="review-heading"
                      className="text-[16px] font-extrabold text-[#141517]"
                    >
                      Quick revisit before moving on
                    </h2>
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-red-700 ring-1 ring-red-200">
                    {reviewLessons.reduce((sum, l) => sum + l.missed, 0)} concepts to fix
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {reviewLessons.map((lesson) => (
                    <Link
                      key={lesson.videoId}
                      href={`/study?track=${encodeURIComponent(lesson.track)}&v=${encodeURIComponent(lesson.videoId)}`}
                      className="group flex flex-col justify-between rounded-xl border border-red-200/60 bg-white p-3 shadow-2xs transition hover:-translate-y-0.5 hover:border-red-300 hover:shadow-sm"
                    >
                      <p className="line-clamp-2 text-[13px] font-bold text-[#141517]">
                        {lesson.videoTitle}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] font-semibold">
                        <span className="rounded-full bg-red-50 px-2 py-0.5 tabular-nums text-red-700">
                          {lesson.correct}/{lesson.attempts} solid · {lesson.missed} gap
                          {lesson.missed === 1 ? "" : "s"}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[#141517] group-hover:underline">
                          Review
                          <ArrowRight className="h-3 w-3" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Continue Learning (Recent history) */}
            {recent.length > 0 && activeFilter === "all" && !searchQuery.trim() && (
              <section className="mt-8" aria-labelledby="continue-heading">
                <div className="mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#C98216]" />
                  <h2 id="continue-heading" className="text-[16px] font-bold text-[#141517]">
                    Continue Learning
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {recent.slice(0, 3).map((item) => (
                    <Link
                      key={item.videoId}
                      href={`/study?track=${encodeURIComponent(item.track)}&v=${encodeURIComponent(item.videoId)}`}
                      className="group flex items-center gap-3 rounded-2xl border border-black/[0.06] bg-white p-2.5 shadow-2xs transition hover:border-[#E5B869] hover:shadow-md"
                    >
                      <div className="relative h-16 w-28 shrink-0 overflow-hidden rounded-xl bg-[#14161D]">
                        <img
                          src={`https://i.ytimg.com/vi/${item.videoId}/mqdefault.jpg`}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition group-hover:opacity-100">
                          <Play className="h-5 w-5 fill-white text-white" />
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-[13px] font-bold leading-snug text-[#141517]">
                          {item.title}
                        </p>
                        <p className="mt-0.5 truncate text-[11.5px] text-[#666A73]">
                          {item.channel}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Topic Filter Chips */}
            <section className="mt-8 flex flex-wrap items-center gap-2" aria-label="Feed filters">
              <button
                type="button"
                onClick={() => setActiveFilter("all")}
                className={`rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                  activeFilter === "all"
                    ? "bg-[#141517] text-white"
                    : "border border-black/[0.08] bg-white text-[#3C4048] hover:bg-[#F3EFE6]"
                }`}
              >
                For You
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter("saved")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                  activeFilter === "saved"
                    ? "bg-[#141517] text-white"
                    : "border border-black/[0.08] bg-white text-[#3C4048] hover:bg-[#F3EFE6]"
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Saved ({savedIds.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveFilter("cs50_all")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                  activeFilter === "cs50_all"
                    ? "bg-[#FCE8BE] text-[#141517] ring-1 ring-[#DF9E32]/40"
                    : "border border-[#D9982E]/35 bg-[#FDF5E3] text-[#4A340E] hover:bg-[#FCE8BE]"
                }`}
              >
                CS50 Courses ({COURSE_SERIES.length})
              </button>

              {topicChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setActiveFilter(chip.id)}
                  className={`rounded-full px-4 py-2 text-[13px] font-semibold transition ${
                    activeFilter === chip.id
                      ? "bg-[#FCE8BE] text-[#141517] ring-1 ring-[#DF9E32]/40"
                      : "border border-black/[0.08] bg-white text-[#3C4048] hover:bg-[#F3EFE6]"
                  }`}
                >
                  {chip.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() => setShowAllTopics((v) => !v)}
                className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-[12.5px] font-semibold text-[#6B5427] transition hover:text-[#141517]"
              >
                <Compass className="h-3.5 w-3.5" />
                {showAllTopics ? "My topics only" : "Browse all topics"}
              </button>
            </section>

            {/* Structured Course Series Section (all 4 Harvard CS50 courses bundled professionally) */}
            {(activeFilter === "all" || activeFilter === "cs50_all") && !searchQuery.trim() && (
              <section className="mt-6" aria-labelledby="courses-heading">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                      Harvard University · Full Lecture Series
                    </p>
                    <h2
                      id="courses-heading"
                      className="text-[18px] font-extrabold tracking-[-0.02em] text-[#141517]"
                    >
                      Structured Courses
                    </h2>
                  </div>
                  <span className="rounded-full bg-[#FCE8BE]/80 px-2.5 py-0.5 text-[11px] font-bold text-[#4A340E]">
                    {COURSE_SERIES.length} Courses · {seriesTotalLectures} Lectures
                  </span>
                </div>
                <div
                  className={`grid grid-cols-1 gap-4 ${
                    activeFilter === "cs50_all" ? "" : "lg:grid-cols-2"
                  }`}
                >
                  {COURSE_SERIES.map((series) => (
                    <CourseSeriesCard
                      key={`${series.track}-${activeFilter}`}
                      title={series.title}
                      provider={series.provider}
                      subtitle={series.subtitle}
                      modules={series.modules}
                      courses={getPlaylistCourses(series.track)}
                      visitedVideoIds={seriesVisitedMerged}
                      compact={activeFilter !== "cs50_all"}
                      defaultExpanded={activeFilter === "cs50_all"}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Personalized Individual Lessons Grid */}
            {activeFilter !== "cs50_all" && (
            <section className="mt-8" aria-label="Curated lessons">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-[18px] font-extrabold tracking-[-0.02em] text-[#141517]">
                  {activeFilter === "saved" ? "Saved Lessons" : "Curated Lessons for You"}
                </h2>
                <span className="text-[12px] font-semibold text-[#6B6F78]">
                  {visibleCourses.length} lesson{visibleCourses.length === 1 ? "" : "s"}
                </span>
              </div>
              {feedLoading ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {[0, 1, 2, 3, 4, 5].map((i) => (
                    <div
                      key={i}
                      className="h-72 animate-pulse rounded-[22px] border border-black/[0.05] bg-white/70"
                    />
                  ))}
                </div>
              ) : visibleCourses.length === 0 ? (
                <div className="flex flex-col items-center rounded-[24px] border border-dashed border-black/15 bg-white/70 px-6 py-12 text-center">
                  <StudyMascot pose="search" size={112} className="mb-2" />
                  <p className="text-[16px] font-bold text-[#141517]">
                    {activeFilter === "saved"
                      ? "No saved lessons yet"
                      : "No matching lessons found"}
                  </p>
                  <p className="mt-1 text-[13.5px] text-[#5C6069]">
                    {activeFilter === "saved"
                      ? "Click the bookmark icon on any lesson to save it for later."
                      : "Try clearing your search or switching to For You."}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveFilter("all");
                      setSearchQuery("");
                    }}
                    className="mt-4 rounded-full bg-[#141517] px-5 py-2 text-xs font-semibold text-white"
                  >
                    Show all recommendations
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleCourses.map((course) => {
                    const isSaved = savedIds.includes(course.videoId);
                    return (
                      <Link
                        key={course.id}
                        href={`/study?track=${encodeURIComponent(course.track)}&v=${encodeURIComponent(course.videoId)}`}
                        className="group flex flex-col overflow-hidden rounded-[22px] border border-black/[0.06] bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-[#E5B869] hover:shadow-lg"
                      >
                        <div className="relative aspect-video w-full overflow-hidden bg-[#14161D]">
                          <img
                            src={`https://i.ytimg.com/vi/${course.videoId}/mqdefault.jpg`}
                            alt={course.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                          <span className="absolute right-2.5 bottom-2.5 rounded-md bg-black/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-white">
                            {course.duration}
                          </span>
                          <span className="absolute top-2.5 left-2.5 rounded-full bg-[#E6F5E9]/95 px-2 py-0.5 text-[10.5px] font-bold text-[#1F6B30] shadow-xs">
                            {course.match}% match
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleBookmark(e, course.videoId)}
                            aria-label={isSaved ? "Remove bookmark" : "Save lesson"}
                            aria-pressed={isSaved}
                            className={`absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-sm transition ${
                              isSaved
                                ? "bg-[#FCE8BE] text-[#141517]"
                                : "bg-black/45 text-white hover:bg-black/70"
                            }`}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
                          </button>
                        </div>

                        <div className="flex flex-1 flex-col p-4">
                          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#7A6232]">
                            <span className="rounded-full bg-[#F8F1E1] px-2 py-0.5">
                              {getTopicLabel(course.topic)}
                            </span>
                            <span className="text-[#8E929B]">·</span>
                            <span className="inline-flex items-center gap-1 text-[#575B63]">
                              {course.channel}
                              <BadgeCheck className="h-3.5 w-3.5 text-[#4B79C8]" />
                            </span>
                          </div>

                          <h3 className="mt-2.5 text-[15.5px] font-bold leading-snug text-[#141517] transition group-hover:text-[#9E6710]">
                            {course.title}
                          </h3>
                          <p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-[#5B5F68]">
                            {course.summary}
                          </p>

                          <div className="mt-4 flex items-center justify-between border-t border-black/[0.05] pt-3 text-[12px] font-semibold text-[#141517]">
                            <span className="inline-flex items-center gap-1.5">
                              <Play className="h-3 w-3 fill-[#141517]" />
                              Open in Study Room
                            </span>
                            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
            </section>
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
