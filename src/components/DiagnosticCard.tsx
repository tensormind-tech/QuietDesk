"use client";

import React, { useState } from "react";
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  Clock,
  Sparkles,
  Target,
} from "lucide-react";
import type { VideoDiagnostic } from "@/lib/diagnosticEngine";

export function DiagnosticCard({
  diagnostic,
  onSeekTo,
  onDrillWithAi,
  onOpenQuiz,
}: {
  diagnostic: VideoDiagnostic;
  onSeekTo: (seconds: number) => void;
  onDrillWithAi: (prompt: string) => void;
  onOpenQuiz: () => void;
}) {
  const [open, setOpen] = useState(diagnostic.missedQuizCount > 0);

  const badgeTone =
    diagnostic.status === "mastered"
      ? "bg-[#E7F4EA] text-[#1E6A31]"
      : diagnostic.status === "needs_review"
        ? "bg-red-50 text-red-700 ring-1 ring-red-200"
        : diagnostic.status === "warming_up"
          ? "bg-[#FCE8BE] text-[#4E3710]"
          : "bg-[#F3EFE6] text-[#575B63]";

  return (
    <section
      aria-label="Confusion and mastery diagnostic"
      className="rounded-2xl border border-black/[0.07] bg-white shadow-2xs"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-left transition hover:bg-[#FAF8F4] rounded-2xl"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#E2EEFC] text-[#1D4E89]">
            <Activity className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] font-extrabold text-[#141517]">
                Confusion &amp; Mastery Diagnostic
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold ${badgeTone}`}
              >
                {diagnostic.statusLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#6B6F78]">
              {diagnostic.readinessScore !== null
                ? `Readiness: ${diagnostic.readinessScore}% · ${diagnostic.correctQuizCount}/${diagnostic.totalQuizAttempts} quiz concepts solid`
                : "Combines your quiz misses, AI questions, snaps & notes to pinpoint weak spots"}
            </p>
          </div>
        </div>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#666A73] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <div className="space-y-3 border-t border-black/[0.06] px-4 py-3.5 text-xs">
          {/* Signal Breakdown Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-semibold text-[#4A4E57] ring-1 ring-black/[0.06]">
              Quiz misses:{" "}
              <strong className="tabular-nums text-[#141517]">
                {diagnostic.missedQuizCount}
              </strong>
            </span>
            <span className="rounded-full bg-[#E2EEFC] px-2.5 py-1 text-[11px] font-semibold text-[#1D4E89]">
              AI asks: <strong className="tabular-nums">{diagnostic.aiAskCount}</strong>
            </span>
            <span className="rounded-full bg-[#DCF2EB] px-2.5 py-1 text-[11px] font-semibold text-[#156950]">
              Snaps: <strong className="tabular-nums">{diagnostic.snapCount}</strong>
            </span>
            <span className="rounded-full bg-[#FCE8BE] px-2.5 py-1 text-[11px] font-semibold text-[#4E3710]">
              Notes: <strong className="tabular-nums">{diagnostic.noteCount}</strong>
            </span>
          </div>

          {/* Ranked Weak Moments */}
          {diagnostic.weakMoments.length > 0 ? (
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A7E87]">
                Top Moments to Revisit
              </p>
              {diagnostic.weakMoments.map((w) => {
                const tags: string[] = [];
                if (w.missedQuizCount > 0) {
                  tags.push(`${w.missedQuizCount} missed quiz`);
                }
                if (w.aiAskCount > 0) tags.push(`${w.aiAskCount} AI Q`);
                if (w.snapCount > 0) tags.push(`${w.snapCount} snap`);
                if (w.noteCount > 0) tags.push(`${w.noteCount} note`);

                return (
                  <div
                    key={w.windowStart}
                    className="flex flex-col gap-2 rounded-xl border border-black/[0.06] bg-[#FAF8F4] p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSeekTo(w.windowStart)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#E2EEFC] px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-[#1D4E89] transition hover:bg-[#CFE2FA]"
                        >
                          <Clock className="h-2.5 w-2.5" />
                          {w.timestamp}
                        </button>
                        <span className="text-[10.5px] font-semibold text-[#666A73]">
                          {tags.join(" · ")}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] font-semibold text-[#25282E]">
                        {w.headline}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDrillWithAi(w.drillPrompt)}
                      className="inline-flex shrink-0 items-center justify-center gap-1 rounded-full bg-[#FCE8BE] px-3 py-1.5 text-[11px] font-bold text-[#47310B] transition hover:bg-[#F7DC9F]"
                    >
                      <Sparkles className="h-3 w-3 text-[#C98216]" />
                      Drill with Doo
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-2.5 rounded-xl border border-dashed border-black/10 bg-[#FAF8F4] p-3 sm:flex-row sm:items-center">
              <div className="flex items-start gap-2">
                {diagnostic.status === "mastered" ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1E8E5A]" />
                ) : (
                  <Target className="mt-0.5 h-4 w-4 shrink-0 text-[#C98216]" />
                )}
                <p className="text-[12px] text-[#4E525B]">
                  {diagnostic.status === "mastered"
                    ? "Zero knowledge gaps detected on this lesson. Ready for the next video!"
                    : "Take the quick Quiz (or ask AI when stuck) to generate your personal gap map."}
                </p>
              </div>
              {diagnostic.status !== "mastered" && (
                <button
                  type="button"
                  onClick={onOpenQuiz}
                  className="shrink-0 rounded-full bg-[#141517] px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#2A2C31]"
                >
                  Open Quiz
                </button>
              )}
            </div>
          )}

          {/* Actionable Next Steps */}
          <div className="rounded-xl bg-[#FDF6E6] px-3.5 py-2.5">
            <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
              Recommended Revision Plan
            </p>
            <ul className="mt-1.5 space-y-1 text-[11.5px] text-[#4E3A1C]">
              {diagnostic.revisionSteps.map((step, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="mt-0.5 font-extrabold tabular-nums text-[#C98216]">
                    {i + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
