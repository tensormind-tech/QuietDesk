"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  GitBranch,
  GraduationCap,
  Lock,
  Sparkles,
} from "lucide-react";
import type { ConceptNode, LessonConceptGraph } from "@/data/conceptGraphs";
import type { QuizAttemptRecord } from "@/lib/diagnosticEngine";
import type { FeynmanAttempt } from "@/lib/feynmanStore";
import { formatTimestamp } from "./YouTubeStudyPlayer";

type NodeStatus = "mastered" | "fragile" | "gap" | "untouched";

interface ComputedNode {
  node: ConceptNode;
  status: NodeStatus;
  feynmanScore: number | null;
  quizMisses: number;
  quizHits: number;
  aiCount: number;
  isRootCause: boolean;
  x: number;
  y: number;
}

const COL_X = [100, 290, 480, 670];
const ROW_Y = (row: number) => (row === 0 ? 54 : row === 1 ? 148 : 101);

export function ConceptGraphCard({
  graph,
  videoId,
  quizAttempts,
  feynmanMap,
  aiLabels,
  lockedTeachDoo = false,
  onSeekTo,
  onTeachDoo,
  onAskAboutConcept,
}: {
  graph: LessonConceptGraph;
  videoId: string;
  quizAttempts: QuizAttemptRecord[];
  feynmanMap: Record<string, FeynmanAttempt>;
  aiLabels: { seconds: number; label: string }[];
  lockedTeachDoo?: boolean;
  onSeekTo: (seconds: number) => void;
  onTeachDoo: (node: ConceptNode) => void;
  onAskAboutConcept: (prompt: string) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(() => {
    const mid = graph.nodes[Math.min(2, graph.nodes.length - 1)];
    return mid?.id ?? graph.nodes[0]?.id ?? "";
  });

  // Reset selected node smoothly if graph changes
  const nodesWithState = useMemo<ComputedNode[]>(() => {
    const attempts = quizAttempts.filter((a) => a.videoId === videoId);

    const raw: ComputedNode[] = graph.nodes.map((node) => {
      const f = feynmanMap[node.id];
      const feynmanScore = f ? f.xray.score : null;

      let quizMisses = 0;
      let quizHits = 0;
      for (const a of attempts) {
        const qText = a.question.toLowerCase();
        const kwMatch = node.keywords.some((kw) => qText.includes(kw.toLowerCase()));
        const timeMatch = Math.abs((a.hintSeconds || 0) - node.timestampSeconds) <= 95;
        if (kwMatch || timeMatch) {
          if (a.correct) quizHits++;
          else quizMisses++;
        }
      }

      let aiCount = 0;
      for (const ai of aiLabels) {
        const lText = ai.label.toLowerCase();
        const kwMatch = node.keywords.some((kw) => lText.includes(kw.toLowerCase()));
        const timeMatch = Math.abs(ai.seconds - node.timestampSeconds) <= 95;
        if (kwMatch || timeMatch) aiCount++;
      }

      let status: NodeStatus = "untouched";
      if (feynmanScore !== null) {
        status = feynmanScore >= 75 ? "mastered" : feynmanScore >= 45 ? "fragile" : "gap";
      } else if (quizMisses > 0) {
        status = "gap";
      } else if (quizHits > 0 && aiCount === 0) {
        status = "mastered";
      } else if (quizHits > 0 || aiCount > 0) {
        status = "fragile";
      }

      const colIdx = Math.max(0, Math.min(3, node.col));
      return {
        node,
        status,
        feynmanScore,
        quizMisses,
        quizHits,
        aiCount,
        isRootCause: false,
        x: COL_X[colIdx],
        y: ROW_Y(node.row),
      };
    });

    // Root-cause prerequisite tracing:
    // If a downstream node is a Gap/Fragile, highlight unmastered prerequisite nodes!
    const byId = new Map(raw.map((n) => [n.node.id, n]));
    for (const item of raw) {
      if (item.status === "gap") {
        for (const preId of item.node.prerequisites) {
          const pre = byId.get(preId);
          if (pre && pre.status !== "mastered") {
            pre.isRootCause = true;
          }
        }
      }
    }

    return raw;
  }, [graph.nodes, quizAttempts, videoId, feynmanMap, aiLabels]);

  const byId = useMemo(
    () => new Map(nodesWithState.map((n) => [n.node.id, n])),
    [nodesWithState]
  );

  const selected =
    byId.get(selectedId) ??
    nodesWithState.find((n) => n.status === "gap") ??
    nodesWithState.find((n) => n.isRootCause) ??
    nodesWithState[0];

  const masteredCount = nodesWithState.filter((n) => n.status === "mastered").length;
  const gapCount = nodesWithState.filter((n) => n.status === "gap").length;
  const repairNode = nodesWithState.find((n) => n.isRootCause);

  return (
    <section
      aria-label="Interactive prerequisite concept graph"
      className="rounded-2xl border border-black/[0.07] bg-white p-4 shadow-2xs"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#FCE8BE] text-[#4E3710]">
            <GitBranch className="h-4 w-4 text-[#C98216]" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[13.5px] font-extrabold tracking-tight text-[#141517]">
                Prerequisite Concept Map
              </h2>
              <span className="rounded-full bg-[#E7F4EA] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#1E6A31]">
                {masteredCount}/{nodesWithState.length} mastered
              </span>
              {gapCount > 0 && (
                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold tabular-nums text-red-700 ring-1 ring-red-200">
                  {gapCount} gap{gapCount === 1 ? "" : "s"}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#666A73]">
              Click any node to jump back or <strong className="text-[#141517]">Teach Doo</strong> for a live Feynman X-Ray.
            </p>
          </div>
        </div>

        {/* Mini Legend */}
        <div className="flex flex-wrap items-center gap-2.5 text-[10.5px] font-semibold text-[#5C6069]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#22A06B]" />
            Solid
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E89B2D]" />
            Fragile
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-full bg-[#DC4C41]" />
            Gap
          </span>
        </div>
      </div>

      {/* Root-Cause Alert Banner */}
      {repairNode && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/70 bg-[#FDF6E6] px-3 py-2 text-[11.5px] text-[#4E3710]">
          <span className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#C98216]" />
            Root-cause prerequisite detected:{" "}
            <strong className="underline decoration-[#E5AE4E] underline-offset-2">
              {repairNode.node.label}
            </strong>{" "}
            supports your flagged gap. Repair this first!
          </span>
          <button
            type="button"
            onClick={() => onTeachDoo(repairNode.node)}
            className="rounded-full bg-[#141517] px-3 py-1 text-[10.5px] font-bold text-white transition hover:bg-[#2A2C31]"
          >
            Fix First →
          </button>
        </div>
      )}

      {/* Interactive SVG DAG */}
      <div className="qd-slim-scroll mt-3 overflow-x-auto rounded-xl border border-black/[0.05] bg-[#FAF8F4] px-2 py-2">
        <svg
          viewBox="0 0 770 202"
          className="h-[188px] w-full min-w-[560px]"
          role="img"
          aria-label="Concept prerequisite dependency graph"
        >
          <defs>
            <marker
              id="qd-arrow-muted"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#9BA2AE" />
            </marker>
            <marker
              id="qd-arrow-alert"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#DC4C41" />
            </marker>
          </defs>

          {/* Prerequisite Edges */}
          {nodesWithState.map((target) =>
            target.node.prerequisites.map((preId) => {
              const source = byId.get(preId);
              if (!source) return null;
              const repairEdge = target.status === "gap" && source.status !== "mastered";
              const x1 = source.x + 68;
              const y1 = source.y;
              const x2 = target.x - 68;
              const y2 = target.y;
              const midX = (x1 + x2) / 2;
              return (
                <path
                  key={`${preId}-${target.node.id}`}
                  d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                  fill="none"
                  stroke={repairEdge ? "#DC4C41" : "#9BA2AE"}
                  strokeWidth={repairEdge ? 2.6 : 1.7}
                  strokeDasharray={repairEdge ? "6 4" : undefined}
                  opacity={repairEdge ? 0.95 : 0.6}
                  markerEnd={repairEdge ? "url(#qd-arrow-alert)" : "url(#qd-arrow-muted)"}
                />
              );
            })
          )}

          {/* Nodes */}
          {nodesWithState.map((item) => {
            const isSelected = selected?.node.id === item.node.id;
            const fill =
              item.status === "mastered"
                ? "#E7F4EA"
                : item.status === "fragile"
                  ? "#FDF0D1"
                  : item.status === "gap"
                    ? "#FEECEC"
                    : "#FFFFFF";
            const stroke =
              item.status === "mastered"
                ? "#22A06B"
                : item.status === "fragile"
                  ? "#E89B2D"
                  : item.status === "gap"
                    ? "#DC4C41"
                    : item.isRootCause
                      ? "#DC4C41"
                      : "#CBD1DA";
            const textFill =
              item.status === "mastered"
                ? "#14532D"
                : item.status === "fragile"
                  ? "#78350F"
                  : item.status === "gap"
                    ? "#7F1D1D"
                    : "#141517";
            const subLabel =
              item.feynmanScore !== null
                ? `X-Ray ${item.feynmanScore}%`
                : item.isRootCause
                  ? "Fix first!"
                  : item.status === "gap"
                    ? "Needs review"
                    : item.status === "mastered"
                      ? "Solid"
                      : formatTimestamp(item.node.timestampSeconds);

            return (
              <g
                key={item.node.id}
                transform={`translate(${item.x - 68}, ${item.y - 28})`}
                onClick={() => setSelectedId(item.node.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`${item.node.label}: ${subLabel}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSelectedId(item.node.id);
                  }
                }}
              >
                {isSelected && (
                  <rect
                    x="-4"
                    y="-4"
                    width="144"
                    height="64"
                    rx="16"
                    fill="none"
                    stroke="#141517"
                    strokeWidth="1.6"
                    strokeOpacity="0.35"
                  />
                )}
                <rect
                  width="136"
                  height="56"
                  rx="13"
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected || item.isRootCause ? 2.4 : 1.7}
                  className={item.status === "gap" || item.isRootCause ? "qd-node-pulse" : ""}
                />
                <text
                  x="68"
                  y="24"
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="800"
                  fill={textFill}
                  style={{ fontFamily: "Plus Jakarta Sans, system-ui, sans-serif" }}
                >
                  {item.node.label.length > 18
                    ? `${item.node.label.slice(0, 17)}…`
                    : item.node.label}
                </text>
                <text
                  x="68"
                  y="41"
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill={textFill}
                  opacity="0.8"
                  style={{ fontFamily: "Plus Jakarta Sans, system-ui, sans-serif" }}
                >
                  {subLabel}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector */}
      {selected && (
        <div className="mt-3 flex flex-col justify-between gap-3 rounded-xl border border-black/[0.06] bg-[#FAF8F4] p-3.5 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-extrabold text-[#141517]">
                {selected.node.label}
              </span>
              {selected.status === "mastered" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#E7F4EA] px-2 py-0.5 text-[10px] font-bold text-[#1E6A31]">
                  <CheckCircle2 className="h-3 w-3" />
                  Mastered
                </span>
              )}
              {selected.feynmanScore !== null && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#4E3710] ring-1 ring-black/[0.08]">
                  Feynman: {selected.feynmanScore}/100
                </span>
              )}
              <button
                type="button"
                onClick={() => onSeekTo(selected.node.timestampSeconds)}
                className="inline-flex items-center gap-1 rounded-full bg-[#E2EEFC] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#1D4E89] transition hover:bg-[#CFE2FA]"
              >
                <Clock className="h-2.5 w-2.5" />
                {formatTimestamp(selected.node.timestampSeconds)}
              </button>
            </div>
            <p className="mt-1 text-[12px] leading-snug text-[#4E525B]">
              {selected.node.shortDesc}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onAskAboutConcept(
                  `Explain "${selected.node.label}" simply with an intuitive example (${selected.node.shortDesc}).`
                )
              }
              className="inline-flex items-center gap-1 rounded-full border border-black/[0.1] bg-white px-3 py-1.5 text-[11.5px] font-semibold text-[#141517] transition hover:bg-[#F3EFE6]"
            >
              <Sparkles className="h-3 w-3 text-[#C98216]" />
              Ask AI
            </button>
            <button
              type="button"
              onClick={() => onTeachDoo(selected.node)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-3.5 py-1.5 text-[11.5px] font-bold text-white shadow-xs transition hover:-translate-y-0.5 hover:bg-[#2A2C31]"
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#F8D072]" />
              Teach Doo
              {lockedTeachDoo && <Lock className="h-3 w-3 opacity-75" />}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
