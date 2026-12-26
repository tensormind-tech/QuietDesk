"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, Flame, Play, RefreshCw } from "lucide-react";
import { StudyMascot } from "./StudyMascot";
import { getDooMotivation, type StudySnapshot } from "@/lib/studyTracker";

export function StudyProgressCard({
  snapshot,
  motivationVariant,
  onNextMotivation,
  ctaHref,
  ctaLabel,
}: {
  snapshot: StudySnapshot;
  motivationVariant: number;
  onNextMotivation: () => void;
  ctaHref: string;
  ctaLabel: string;
}) {
  const motivation = getDooMotivation(snapshot, motivationVariant);

  // SVG Ring geometry
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - snapshot.progressPct / 100);
  const maxBar = Math.max(
    snapshot.goalMinutes,
    ...snapshot.weeklyBars.map((b) => b.minutes),
    10
  );

  return (
    <section
      aria-label="Daily study goal tracker and Doo motivation"
      className="mt-5 grid grid-cols-1 gap-4 rounded-[24px] border border-[#E6C584]/45 bg-gradient-to-br from-[#FFFDF8] via-[#FDF6E6]/90 to-[#F9EED7]/75 p-4 shadow-xs sm:p-5 lg:grid-cols-[auto_minmax(0,1fr)_270px] lg:items-center lg:gap-6"
    >
      {/* Left: Daily Goal Ring */}
      <div className="flex items-center gap-4 lg:flex-col lg:gap-1.5">
        <div className="relative flex h-[96px] w-[96px] shrink-0 items-center justify-center">
          <svg
            viewBox="0 0 96 96"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke="rgba(20,21,23,0.08)"
              strokeWidth="9"
            />
            <circle
              cx="48"
              cy="48"
              r={radius}
              fill="none"
              stroke={snapshot.goalMet ? "#22A06B" : "#E89B2D"}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-700 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[20px] font-extrabold leading-none tabular-nums text-[#141517]">
              {snapshot.todayMinutes}m
            </span>
            <span className="mt-1 text-[10.5px] font-semibold tabular-nums text-[#6B5B3B]">
              of {snapshot.goalMinutes}m
            </span>
          </div>
        </div>
        <div className="lg:text-center">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
              snapshot.goalMet
                ? "bg-[#E2F5E9] text-[#186A3B]"
                : "bg-[#FCE8BE] text-[#6B4408]"
            }`}
          >
            {snapshot.goalMet ? (
              <>
                <CheckCircle2 className="h-3 w-3" />
                {snapshot.bonusMinutes > 0
                  ? `+${snapshot.bonusMinutes}m bonus`
                  : "Goal met"}
              </>
            ) : (
              `${snapshot.remainingMinutes}m left`
            )}
          </span>
          <p className="mt-1 text-[11px] font-medium text-[#6C6047] lg:hidden">
            Active watch time today
          </p>
        </div>
      </div>

      {/* Center: Doo Mascot + Motivation Line */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <StudyMascot
          key={motivation.pose}
          pose={motivation.pose}
          size={92}
          className="qd-pop shrink-0 self-center sm:self-auto"
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
              Doo&apos;s Daily Coach
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-[#8A5106] ring-1 ring-[#E4B35B]/45">
              <Flame className="h-3 w-3 fill-[#F4A128] text-[#C87809]" />
              {snapshot.currentStreak}-day streak
            </span>
          </div>
          <h2 className="mt-1 text-[17px] font-extrabold leading-snug tracking-[-0.02em] text-[#141517]">
            {motivation.headline}
          </h2>
          <p className="mt-0.5 text-[13px] leading-relaxed text-[#4E4638]">
            {motivation.line}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Link
              href={ctaHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-4 py-2 text-[12px] font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#2A2C31]"
            >
              <Play className="h-3 w-3 fill-white" />
              {ctaLabel}
              <ArrowRight className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={onNextMotivation}
              className="inline-flex items-center gap-1 rounded-full bg-white/90 px-3 py-2 text-[11.5px] font-semibold text-[#3C3528] ring-1 ring-black/[0.08] transition hover:bg-white"
            >
              <RefreshCw className="h-3 w-3" />
              New boost
            </button>
          </div>
        </div>
      </div>

      {/* Right: 7-Day Study Analytics Mini Chart */}
      <div className="rounded-2xl border border-black/[0.06] bg-white/85 p-3.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11.5px] font-bold text-[#141517]">Last 7 Days</p>
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold tabular-nums text-[#5A5E66]">
            <Clock className="h-3 w-3 text-[#C98216]" />
            {snapshot.weeklyMinutes} min total
          </span>
        </div>

        {/* Bar chart */}
        <div className="relative mt-3 flex h-[76px] items-end justify-between gap-1.5 pt-2">
          {/* Subtle Goal Target Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#D9982E]/50"
            style={{
              bottom: `${Math.min(92, Math.max(18, Math.round((snapshot.goalMinutes / maxBar) * 60)))}px`,
            }}
          />

          {snapshot.weeklyBars.map((bar) => {
            const pctHeight = bar.minutes > 0 ? Math.max(10, Math.round((bar.minutes / maxBar) * 100)) : 5;
            return (
              <div
                key={bar.dateKey}
                title={`${bar.label}: ${bar.minutes} min${bar.metGoal ? " (goal met)" : ""}`}
                className="flex h-full flex-1 flex-col items-center justify-end gap-1"
              >
                <div className="flex h-[58px] w-full items-end justify-center">
                  <div
                    className={`w-full max-w-[20px] rounded-t-md transition-all duration-500 ${
                      bar.metGoal
                        ? "bg-[#22A06B]"
                        : bar.isToday
                          ? "bg-[#E89B2D]"
                          : bar.minutes > 0
                            ? "bg-[#E5C996]"
                            : "bg-black/[0.06]"
                    }`}
                    style={{ height: `${pctHeight}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-bold ${
                    bar.isToday ? "text-[#141517]" : "text-[#7A7E87]"
                  }`}
                >
                  {bar.label.slice(0, 1)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-2.5 flex items-center justify-between border-t border-black/[0.05] pt-2 text-[10.5px] font-semibold text-[#5C6069]">
          <span>
            Best streak: <strong className="text-[#141517]">{snapshot.bestStreak}d</strong>
          </span>
          <span>
            Today:{" "}
            <strong className="text-[#141517]">
              {snapshot.uniqueVideosToday}{" "}
              {snapshot.uniqueVideosToday === 1 ? "video" : "videos"}
            </strong>
          </span>
        </div>
      </div>
    </section>
  );
}
