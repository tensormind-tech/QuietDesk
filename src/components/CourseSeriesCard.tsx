"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  ListVideo,
  Play,
} from "lucide-react";
import { stripLecturePrefix, type CatalogCourse } from "@/lib/catalog";

export function CourseSeriesCard({
  title,
  provider,
  subtitle,
  modules,
  courses,
  visitedVideoIds,
  defaultExpanded = false,
  compact = false,
}: {
  title: string;
  provider: string;
  subtitle: string;
  modules: string[];
  courses: CatalogCourse[];
  visitedVideoIds: string[];
  defaultExpanded?: boolean;
  compact?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);

  if (courses.length === 0) return null;

  const visitedSet = new Set(visitedVideoIds);
  const completedCount = courses.filter((c) => visitedSet.has(c.videoId)).length;
  const pct = Math.round((completedCount / courses.length) * 100);

  const nextLecture =
    completedCount > 0 && completedCount < courses.length
      ? courses.find((c) => !visitedSet.has(c.videoId)) ?? courses[0]
      : courses[0];
  const nextIdx = Math.max(
    0,
    courses.findIndex((c) => c.videoId === nextLecture.videoId)
  );
  const heroThumbId = courses[0].videoId;

  return (
    <article className="flex flex-col overflow-hidden rounded-[24px] border border-[#E6C584]/55 bg-gradient-to-br from-[#FFFDF9] via-white to-[#FAF4E8]/80 shadow-[0_12px_32px_-22px_rgba(24,22,18,0.2)] transition hover:border-[#DF9E32]/70">
      <div
        className={`grid flex-1 grid-cols-1 gap-4 p-5 ${
          compact
            ? ""
            : "sm:p-6 lg:grid-cols-[270px_minmax(0,1fr)] lg:items-center lg:gap-6"
        }`}
      >
        {/* Stacked Thumbnail Deck */}
        <Link
          href={`/study?track=${encodeURIComponent(nextLecture.track)}&v=${encodeURIComponent(nextLecture.videoId)}`}
          className="group relative block pb-2.5 pr-2.5"
        >
          <div
            aria-hidden="true"
            className="absolute top-2.5 right-0 bottom-0 left-5 rounded-2xl border border-black/[0.08] bg-[#E8E2D4]"
          />
          <div
            aria-hidden="true"
            className="absolute top-1.5 right-1.5 bottom-1.5 left-2.5 rounded-2xl border border-black/[0.08] bg-[#F2ECE0]"
          />

          <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#14161D] shadow-md ring-1 ring-black/10">
            <img
              src={`https://i.ytimg.com/vi/${heroThumbId}/hqdefault.jpg`}
              alt={title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#F8D072] backdrop-blur-sm">
              <ListVideo className="h-3 w-3" />
              {courses.length} Lectures
            </span>
            <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-[#141517] shadow-sm transition group-hover:scale-105">
              <Play className="h-3 w-3 fill-[#141517]" />
              {completedCount > 0 ? `Week ${nextIdx}` : "Start"}
            </span>
          </div>
        </Link>

        {/* Course Details */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <span className="qd-amber-badge inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold text-[#4A340E]">
              Full Course
            </span>
            <span className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#555961]">
              {provider}
              <BadgeCheck className="h-3.5 w-3.5 text-[#4B79C8]" />
            </span>
          </div>

          <h3
            className={`mt-2 font-extrabold leading-tight tracking-[-0.02em] text-[#141517] ${
              compact ? "text-[18px]" : "text-[21px] sm:text-[23px]"
            }`}
          >
            {title}
          </h3>
          <p className="mt-1.5 flex-1 text-[13px] leading-relaxed text-[#52565E]">
            {subtitle}
          </p>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {modules.slice(0, compact ? 5 : modules.length).map((mod) => (
              <span
                key={mod}
                className="rounded-full bg-[#F5F1E8] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#4E4638]"
              >
                {mod}
              </span>
            ))}
          </div>

          {/* Progress Bar + Actions */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-black/[0.05] pt-3">
            <div className="flex min-w-[130px] items-center gap-2">
              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#EFECE5]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    completedCount === courses.length
                      ? "bg-[#22A06B]"
                      : "bg-gradient-to-r from-[#F4B44E] to-[#DF8B1A]"
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="shrink-0 text-[11px] font-bold tabular-nums text-[#555961]">
                {completedCount}/{courses.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                className="inline-flex items-center gap-1 rounded-full border border-black/[0.1] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#141517] transition hover:bg-[#F5F2EB]"
              >
                {expanded ? "Hide" : `Syllabus (${courses.length})`}
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    expanded ? "rotate-180" : ""
                  }`}
                />
              </button>
              <Link
                href={`/study?track=${encodeURIComponent(nextLecture.track)}&v=${encodeURIComponent(nextLecture.videoId)}`}
                className="inline-flex items-center gap-1 rounded-full bg-[#141517] px-3.5 py-1.5 text-[11.5px] font-semibold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#2A2C31]"
              >
                {completedCount > 0 ? `Lecture ${nextIdx}` : "Start"}
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable Compact Syllabus Table */}
      {(expanded || defaultExpanded) && (
        <div className="border-t border-black/[0.06] bg-[#FAF8F4]/70 px-4 py-3.5 sm:px-5">
          <div
            className={`grid grid-cols-1 gap-1.5 ${
              compact ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {courses.map((lec, idx) => {
              const seen = visitedSet.has(lec.videoId);
              return (
                <Link
                  key={lec.videoId}
                  href={`/study?track=${encodeURIComponent(lec.track)}&v=${encodeURIComponent(lec.videoId)}`}
                  className="group flex items-center gap-2.5 rounded-xl border border-black/[0.06] bg-white px-2.5 py-2 transition hover:border-[#DF9E32] hover:bg-[#FDF8EC]"
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold tabular-nums ${
                      seen
                        ? "bg-[#E7F4EA] text-[#1E6A31]"
                        : "bg-[#FCE8BE]/80 text-[#5C3B08]"
                    }`}
                  >
                    {seen ? <CheckCircle2 className="h-3 w-3" /> : `W${idx}`}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-bold text-[#141517] group-hover:text-[#9A600C]">
                      {stripLecturePrefix(lec.title)}
                    </p>
                    <p className="text-[10px] font-semibold text-[#7A7E87]">
                      Lecture {idx} · {lec.duration}
                    </p>
                  </div>
                  <Play className="h-3 w-3 shrink-0 text-[#8A8E97] transition group-hover:fill-[#141517] group-hover:text-[#141517]" />
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </article>
  );
}
