"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Play, ShieldAlert } from "lucide-react";
import { StudyMascot } from "./StudyMascot";
import type { CatalogCourse } from "@/lib/catalog";
import type { VideoIntentVerdict } from "@/lib/studyIntentGuard";

export function FocusShieldCard({
  verdict,
  intendedLabel,
  recommendations,
  onPickLesson,
}: {
  verdict: VideoIntentVerdict;
  intendedLabel: string;
  recommendations: CatalogCourse[];
  onPickLesson: (course: CatalogCourse) => void;
}) {
  return (
    <section
      role="alert"
      aria-label="Focus Shield blocked off-topic video"
      className="relative overflow-hidden rounded-2xl border border-red-200 bg-gradient-to-b from-[#FFF8F6] via-white to-[#FAF8F4] p-5 shadow-md sm:p-7"
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <StudyMascot pose="oops" size={108} className="shrink-0 self-center sm:self-auto" />
        <div className="min-w-0 flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-red-700 ring-1 ring-red-200">
            <ShieldAlert className="h-3.5 w-3.5" />
            Focus Shield · Off-Topic Blocked
          </span>
          <h2 className="mt-2.5 text-[22px] font-extrabold leading-tight tracking-[-0.02em] text-[#141517] sm:text-[26px]">
            This video doesn&apos;t match your study session.
          </h2>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#4E525B]">
            {verdict.reason}
          </p>
        </div>
      </div>

      {/* Side-by-side Intent vs Actual Comparison */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-200/80 bg-[#E7F4EA]/70 p-3.5">
          <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#1E6A31]">
            What You Intend to Study
          </p>
          <p className="mt-1 text-[14px] font-bold text-[#14532D]">{intendedLabel}</p>
        </div>

        <div className="rounded-xl border border-red-200/80 bg-red-50/80 p-3.5">
          <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-red-700">
            What You Tried to Play
          </p>
          <p className="mt-1 truncate text-[13.5px] font-bold text-red-900">
            {verdict.videoTitle}
          </p>
          <p className="mt-0.5 text-[11.5px] font-medium text-red-700/90">
            {verdict.videoChannel} · {verdict.detectedSubject}
          </p>
        </div>
      </div>

      <p className="mt-4 rounded-xl bg-[#FDF6E6] px-3.5 py-2.5 text-[12.5px] font-medium text-[#4E3A1C]">
        <strong className="font-bold">Doo:</strong> {verdict.dooMessage} Watch-time tracking
        is paused so distractions never count toward your daily goal.
      </p>

      {/* Recommended On-Topic Alternatives */}
      {recommendations.length > 0 && (
        <div className="mt-5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A7E87]">
            Jump back into a real lesson instead
          </p>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {recommendations.map((course) => (
              <button
                key={course.videoId}
                type="button"
                onClick={() => onPickLesson(course)}
                className="group flex flex-col justify-between rounded-xl border border-black/[0.07] bg-white p-3 text-left shadow-2xs transition hover:-translate-y-0.5 hover:border-[#DF9E32] hover:bg-[#FDF8EC]"
              >
                <div>
                  <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-[#14161D]">
                    <img
                      src={`https://i.ytimg.com/vi/${course.videoId}/mqdefault.jpg`}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                    <span className="absolute right-1.5 bottom-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                      {course.duration}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[12px] font-bold leading-snug text-[#141517]">
                    {course.title}
                  </p>
                </div>
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[#9A600C]">
                  <Play className="h-2.5 w-2.5 fill-current" />
                  Study this
                  <ArrowRight className="h-2.5 w-2.5" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2.5">
        <Link
          href="/feed"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#2A2C31]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Feed
        </Link>
        <Link
          href="/roadmap"
          className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.12] bg-white px-4 py-2.5 text-xs font-bold text-[#141517] transition hover:bg-[#F3EFE6]"
        >
          Open My Roadmap
        </Link>
      </div>
    </section>
  );
}
