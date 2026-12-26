"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  BookmarkPlus,
  Bug,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  HelpCircle,
  Lightbulb,
  ListOrdered,
  Loader2,
  Lock,
  RotateCcw,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";
import { TUTOR_MODES, getTutorMode, type TutorModeId } from "@/lib/tutorModes";
import { StudyMascot, type MascotPose } from "./StudyMascot";
import { GoogleIcon } from "./GoogleIcon";
import { TurnstileWidget, type TurnstileHandle } from "./TurnstileWidget";
import { formatAuthError, useAuth } from "./AuthProvider";

const MAX_ASKS_PER_USER = 5;

export interface AiChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  timestamp?: string;
  seconds?: number;
  tutorMode?: TutorModeId;
}

function TutorModeIcon({ id, className }: { id: TutorModeId; className?: string }) {
  switch (id) {
    case "eli5":
      return <Lightbulb className={className} />;
    case "steps":
      return <ListOrdered className={className} />;
    case "quiz":
      return <HelpCircle className={className} />;
    case "debug":
      return <Bug className={className} />;
    case "guide":
    default:
      return <Compass className={className} />;
  }
}

function CodeBlock({ lang, code }: { lang: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="qd-code-card overflow-hidden rounded-xl border border-black/15 bg-[#141720] shadow-xs">
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#1C202B] px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-[#9AA4B6]">
        <span>{lang || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold normal-case text-[#D7DFEC] transition hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-2.5 w-2.5 text-[#4ADE80]" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-2.5 w-2.5" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="qd-slim-scroll overflow-x-auto p-3 font-mono text-[11px] leading-[1.6] text-[#EDF1F7]">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/** Safely renders rich Markdown (headings, tables, callouts, numbered/bullet lists, bold/italic/code, copyable code blocks) */
function FormattedAiText({ text }: { text: string }) {
  const segments = text.split(/(```[\s\S]*?```)/g);

  const renderInline = (line: string, keyPrefix: string) => {
    const tokens = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*\s][^*]*\*)/g);
    return tokens.map((tok, i) => {
      if (tok.startsWith("**") && tok.endsWith("**") && tok.length > 4) {
        return (
          <strong key={`${keyPrefix}-${i}`} className="font-bold text-[#141517]">
            {tok.slice(2, -2)}
          </strong>
        );
      }
      if (tok.startsWith("`") && tok.endsWith("`") && tok.length >= 2) {
        return (
          <code
            key={`${keyPrefix}-${i}`}
            className="qd-inline-code rounded-md bg-[#EFECE5] px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#232730]"
          >
            {tok.slice(1, -1)}
          </code>
        );
      }
      if (tok.startsWith("*") && tok.endsWith("*") && tok.length > 2) {
        return (
          <em key={`${keyPrefix}-${i}`} className="italic text-[#343842]">
            {tok.slice(1, -1)}
          </em>
        );
      }
      return <React.Fragment key={`${keyPrefix}-${i}`}>{tok}</React.Fragment>;
    });
  };

  const renderTextBlock = (block: string, sIdx: number) => {
    const lines = block.split("\n");
    const nodes: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const trimmed = lines[i].trim();
      if (!trimmed) {
        i++;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(trimmed)) {
        nodes.push(
          <hr key={`${sIdx}-hr-${i}`} className="my-2 border-black/[0.08]" />
        );
        i++;
        continue;
      }

      // Markdown heading (#, ##, ###)
      const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        nodes.push(
          <h4
            key={`${sIdx}-h-${i}`}
            className="pt-1.5 text-[12.5px] font-extrabold tracking-tight text-[#141517] flex items-center gap-1.5"
          >
            <span className="h-3 w-1 rounded-full bg-[#E89B2D]" aria-hidden="true" />
            <span>{renderInline(headingMatch[2], `${sIdx}-h-${i}`)}</span>
          </h4>
        );
        i++;
        continue;
      }

      // Markdown table (| col | col |)
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        const tableLines: string[] = [];
        while (i < lines.length) {
          const t = lines[i].trim();
          if (t.startsWith("|") && t.endsWith("|")) {
            tableLines.push(t);
            i++;
          } else {
            break;
          }
        }
        const rows = tableLines
          .filter((r) => !/^\|[\s:|-]+\|$/.test(r))
          .map((r) =>
            r
              .slice(1, -1)
              .split("|")
              .map((cell) => cell.trim())
          );
        if (rows.length > 0) {
          const [head, ...body] = rows;
          nodes.push(
            <div
              key={`${sIdx}-tbl-${i}`}
              className="qd-slim-scroll overflow-x-auto rounded-xl border border-black/[0.08] bg-white"
            >
              <table className="w-full border-collapse text-left text-[11.5px]">
                <thead className="bg-[#F6F3EC] text-[#141517]">
                  <tr>
                    {head.map((cell, cIdx) => (
                      <th
                        key={cIdx}
                        className="border-b border-black/[0.08] px-2.5 py-1.5 font-bold"
                      >
                        {renderInline(cell, `${sIdx}-th-${i}-${cIdx}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {body.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="border-b border-black/[0.05] last:border-b-0"
                    >
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-2.5 py-1.5 align-top text-[#2F333C]">
                          {renderInline(cell, `${sIdx}-td-${i}-${rIdx}-${cIdx}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        continue;
      }

      // Blockquote / Takeaway callout
      if (trimmed.startsWith("> ")) {
        const quoteLines: string[] = [];
        while (i < lines.length && lines[i].trim().startsWith("> ")) {
          quoteLines.push(lines[i].trim().slice(2));
          i++;
        }
        nodes.push(
          <div
            key={`${sIdx}-q-${i}`}
            className="qd-ai-callout rounded-xl border-l-[3px] border-[#E5AE4E] bg-[#FDF6E6] px-3 py-2 text-[12px] leading-relaxed text-[#463310]"
          >
            {quoteLines.map((ql, qIdx) => (
              <p key={qIdx}>{renderInline(ql, `${sIdx}-q-${i}-${qIdx}`)}</p>
            ))}
          </div>
        );
        continue;
      }

      // Numbered list item
      const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
      if (numMatch) {
        nodes.push(
          <div key={`${sIdx}-ol-${i}`} className="flex items-start gap-2 pl-0.5">
            <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#FCE8BE] text-[9.5px] font-extrabold tabular-nums text-[#6B4408]">
              {numMatch[1]}
            </span>
            <span className="min-w-0 flex-1">
              {renderInline(numMatch[2], `${sIdx}-ol-${i}`)}
            </span>
          </div>
        );
        i++;
        continue;
      }

      // Bullet list item
      if (trimmed.startsWith("- ") || trimmed.startsWith("* ") || trimmed.startsWith("• ")) {
        nodes.push(
          <div key={`${sIdx}-ul-${i}`} className="flex items-start gap-2 pl-1">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E89B2D]" />
            <span className="min-w-0 flex-1">
              {renderInline(trimmed.slice(2), `${sIdx}-ul-${i}`)}
            </span>
          </div>
        );
        i++;
        continue;
      }

      // Paragraph
      nodes.push(
        <p key={`${sIdx}-p-${i}`} className="leading-[1.6]">
          {renderInline(trimmed, `${sIdx}-p-${i}`)}
        </p>
      );
      i++;
    }

    return <div key={sIdx} className="space-y-1.5">{nodes}</div>;
  };

  return (
    <div className="space-y-2.5 text-[12.5px] leading-[1.6] text-[#2A2D34]">
      {segments.map((seg, sIdx) => {
        if (seg.startsWith("```") && seg.endsWith("```")) {
          const rawInner = seg.slice(3, -3);
          const langMatch = rawInner.match(/^([a-zA-Z0-9_+#.-]+)\r?\n/);
          const lang = langMatch ? langMatch[1] : "";
          const code = (langMatch ? rawInner.slice(langMatch[0].length) : rawInner).trim();
          return <CodeBlock key={sIdx} lang={lang} code={code} />;
        }
        return renderTextBlock(seg, sIdx);
      })}
    </div>
  );
}

export interface DooStudyEvent {
  id: number;
  pose: MascotPose;
  message: string;
}

const MODE_WELCOME_LINES: Record<TutorModeId, string> = {
  guide: "Let's reason it out together — I'll nudge without spoiling!",
  eli5: "Ooh, let's turn this into an easy everyday analogy.",
  steps: "I'll walk you through it cleanly, step by step.",
  quiz: "Ready? Let's test if this moment really stuck!",
  debug: "Show me where it broke — I'll spot the trap!",
};

const TAP_REACTIONS: Array<{ pose: MascotPose; message: string }> = [
  { pose: "wave", message: "Hey! I'm watching this lesson right beside you." },
  { pose: "eureka", message: "Pause & explain one idea in your own words — instant boost!" },
  { pose: "celebrate", message: "You're doing great — one focused minute at a time!" },
  { pose: "listen", message: "Tell me which part felt fuzzy. Zero judgment!" },
];

export interface DooLessonContext {
  courseLabel?: string;
  lessonSummary?: string;
  learnerLevel?: string;
  activeConceptTitle?: string;
  activeConceptDesc?: string;
  activeConceptQuestion?: string;
  prerequisites?: string[];
  conceptRoadmap?: string[];
  missedConcepts?: string[];
  snapsSummary?: string;
  latestQuizScore?: string | null;
}

export function AskAiPanel({
  videoId,
  videoTitle,
  videoChannel = "YouTube",
  timestamp,
  currentSeconds = 0,
  activeTopicTitle = "",
  activeTopicSummary = "",
  thumbnailUrl = "",
  transcriptContext = "",
  notesSummary = "",
  lessonContext = null,
  notesCount = 0,
  snapsCount = 0,
  latestQuizScore = null,
  studyEvent = null,
  onSeekTo,
  onQuestionAsked,
  onSaveAnswerToNotes,
  darkMode = false,
  prefillQuestion = null,
  onPrefillConsumed,
  onGuestTrialCompleted,
}: {
  videoId: string;
  videoTitle: string;
  videoChannel?: string;
  timestamp: string;
  currentSeconds?: number;
  activeTopicTitle?: string;
  activeTopicSummary?: string;
  thumbnailUrl?: string;
  transcriptContext?: string;
  notesSummary?: string;
  lessonContext?: DooLessonContext | null;
  notesCount?: number;
  snapsCount?: number;
  latestQuizScore?: string | null;
  studyEvent?: DooStudyEvent | null;
  onSeekTo?: (seconds: number) => void;
  onQuestionAsked?: (question: string, seconds: number) => void;
  onSaveAnswerToNotes: (text: string, timeTag: string, seconds?: number) => void;
  darkMode?: boolean;
  prefillQuestion?: string | null;
  onPrefillConsumed?: () => void;
  onGuestTrialCompleted?: () => void;
}) {
  const { user, signInWithGoogle } = useAuth();
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [tutorMode, setTutorMode] = useState<TutorModeId>("guide");
  const [guestTrialUsed, setGuestTrialUsed] = useState(false);
  const [transientReaction, setTransientReaction] = useState<{
    pose: MascotPose;
    message: string;
  } | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const reactionTimerRef = useRef<number | null>(null);
  const activeMode = getTutorMode(tutorMode);

  const triggerReaction = (pose: MascotPose, message: string, durationMs = 3600) => {
    setTransientReaction({ pose, message });
    if (reactionTimerRef.current !== null) {
      window.clearTimeout(reactionTimerRef.current);
    }
    reactionTimerRef.current = window.setTimeout(() => {
      setTransientReaction(null);
    }, durationMs);
  };

  useEffect(() => {
    return () => {
      if (reactionTimerRef.current !== null) {
        window.clearTimeout(reactionTimerRef.current);
      }
    };
  }, []);

  // React expressively to study actions happening across the Study Room
  useEffect(() => {
    if (!studyEvent) return;
    triggerReaction(studyEvent.pose, studyEvent.message, 4200);
  }, [studyEvent]);

  useEffect(() => {
    try {
      const savedMode = localStorage.getItem("quietdesk-tutor-mode-v1");
      if (
        savedMode === "guide" ||
        savedMode === "eli5" ||
        savedMode === "steps" ||
        savedMode === "quiz" ||
        savedMode === "debug"
      ) {
        setTutorMode(savedMode);
      }
    } catch {}
  }, []);

  const handleSelectMode = (next: TutorModeId) => {
    setTutorMode(next);
    const modePose: MascotPose =
      next === "eli5"
        ? "eureka"
        : next === "quiz"
          ? "celebrate"
          : next === "debug"
            ? "search"
            : next === "steps"
              ? "notes"
              : "think";
    triggerReaction(modePose, MODE_WELCOME_LINES[next], 3400);
    try {
      localStorage.setItem("quietdesk-tutor-mode-v1", next);
    } catch {}
  };

  const handleTapDoo = () => {
    const nextIdx = tapCount % TAP_REACTIONS.length;
    setTapCount((c) => c + 1);
    const reaction = TAP_REACTIONS[nextIdx];
    triggerReaction(reaction.pose, reaction.message, 3200);
  };

  useEffect(() => {
    try {
      setGuestTrialUsed(localStorage.getItem("quietdesk-guest-ask-used-v1") === "1");
    } catch {}
  }, []);

  useEffect(() => {
    if (prefillQuestion && prefillQuestion.trim()) {
      setPrompt(prefillQuestion);
      onPrefillConsumed?.();
    }
  }, [prefillQuestion, onPrefillConsumed]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usedAsks, setUsedAsks] = useState(0);
  const [resetAt, setResetAt] = useState<number | null>(null);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<TurnstileHandle | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const requiresTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY);

  const localQuotaKey = user ? `quietdesk-ai-asks-${user.uid}` : "";
  const isWindowExpired = resetAt !== null && nowTick >= resetAt;
  const effectiveUsedAsks = isWindowExpired ? 0 : usedAsks;
  const remainingAsks = Math.max(0, MAX_ASKS_PER_USER - effectiveUsedAsks);
  const endpointUrl = process.env.NEXT_PUBLIC_ASK_API_URL || "/api/ask";

  const formatResetCountdown = (targetMs: number | null): string => {
    if (!targetMs) return "12h";
    const diff = Math.max(0, targetMs - nowTick);
    if (diff === 0) return "now";
    const totalMins = Math.ceil(diff / 60_000);
    const hrs = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
    if (hrs > 0) return `${hrs}h`;
    if (mins > 1) return `${mins}m`;
    return "under 1m";
  };

  // Update reset countdown every 30s & auto-refresh UI when the 12h window expires
  useEffect(() => {
    if (!resetAt) return;
    const id = window.setInterval(() => setNowTick(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, [resetAt]);

  const persistLocalQuota = (used: number, nextResetAt: number | null) => {
    setUsedAsks(used);
    setResetAt(nextResetAt);
    setNowTick(Date.now());
    if (!localQuotaKey) return;
    try {
      localStorage.setItem(
        localQuotaKey,
        JSON.stringify({ used, resetAt: nextResetAt })
      );
    } catch {}
  };

  // Sync user's remaining 12-hour ask quota (authoritative Worker first, local cache fallback)
  useEffect(() => {
    if (!user) {
      setUsedAsks(0);
      setResetAt(null);
      return;
    }
    try {
      const raw = localStorage.getItem(localQuotaKey);
      if (raw) {
        if (raw.startsWith("{")) {
          const parsed = JSON.parse(raw) as { used?: number; resetAt?: number | null };
          const cachedReset =
            typeof parsed.resetAt === "number" ? parsed.resetAt : null;
          if (cachedReset && Date.now() >= cachedReset) {
            setUsedAsks(0);
            setResetAt(null);
          } else {
            setUsedAsks(Math.max(0, Number(parsed.used) || 0));
            setResetAt(cachedReset);
          }
        } else {
          // Legacy numeric cache — let Worker overwrite cleanly
          setUsedAsks(Math.max(0, Number(raw) || 0));
        }
      }
    } catch {}

    if (endpointUrl.startsWith("http")) {
      user
        .getIdToken()
        .then((token) =>
          fetch(endpointUrl, {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          })
        )
        .then(async (res) => {
          if (!res.ok) return;
          const data = (await res.json()) as {
            usedAsks?: number;
            resetAt?: number | null;
          };
          if (typeof data.usedAsks === "number") {
            persistLocalQuota(
              data.usedAsks,
              typeof data.resetAt === "number" ? data.resetAt : null
            );
          }
        })
        .catch(() => {});
    }
  }, [user, localQuotaKey, endpointUrl]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, loading]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const sendQuestion = async (rawText: string, modeOverride?: TutorModeId) => {
    const question = rawText.trim();
    const effectiveMode = modeOverride ?? tutorMode;
    if (modeOverride && modeOverride !== tutorMode) {
      setTutorMode(modeOverride);
      try {
        localStorage.setItem("quietdesk-tutor-mode-v1", modeOverride);
      } catch {}
    }
    if (!question || loading) return;
    if (!user && guestTrialUsed) {
      setError("Sign in with Google below to unlock 5 more free AI asks!");
      return;
    }
    if (user && remainingAsks <= 0) {
      setError(
        `You've used all ${MAX_ASKS_PER_USER} free asks — resets in ${formatResetCountdown(resetAt)}.`
      );
      return;
    }
    if (requiresTurnstile && !turnstileToken) {
      setPrompt(question);
      setError("Please complete the quick human check below, then hit send.");
      return;
    }

    setError(null);
    const askedSeconds = Math.floor(currentSeconds);
    const userMsg: AiChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      text: question,
      timestamp,
      seconds: askedSeconds,
      tutorMode: effectiveMode,
    };
    onQuestionAsked?.(question, askedSeconds);
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setPrompt("");
    setLoading(true);

    try {
      // Guest 1-ask real AI trial path (Turnstile-gated, IP & daily capped server-side)
      if (!user) {
        const guestUrl = `${endpointUrl.replace(/\/+$/, "")}/guest-ask`;
        const res = await fetch(guestUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            tutorMode: effectiveMode,
            videoTitle,
            videoChannel,
            timestamp,
            transcriptContext,
            notesSummary,
            lessonContext,
            turnstileToken,
          }),
        });
        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("application/json")) {
          throw new Error(`Unexpected response from Ask AI (${res.status}).`);
        }
        const data = (await res.json()) as {
          reply?: string;
          error?: string;
          requireLogin?: boolean;
        };
        if (!res.ok) {
          if (data.requireLogin) {
            setGuestTrialUsed(true);
            try {
              localStorage.setItem("quietdesk-guest-ask-used-v1", "1");
            } catch {}
            onGuestTrialCompleted?.();
          }
          throw new Error(data.error || "Could not get a trial answer right now.");
        }
        setGuestTrialUsed(true);
        try {
          localStorage.setItem("quietdesk-guest-ask-used-v1", "1");
        } catch {}
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            text: data.reply || "Try rephrasing your question slightly!",
            timestamp,
            seconds: askedSeconds,
            tutorMode: effectiveMode,
          },
        ]);
        onGuestTrialCompleted?.();
        triggerReaction("eureka", "Hope that clicked! Sign in to unlock 5 full asks.", 4200);
        return;
      }

      const idToken = await user.getIdToken();
      const res = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          mode: "chat",
          tutorMode: effectiveMode,
          question,
          videoId,
          videoTitle,
          videoChannel,
          timestamp,
          currentSeconds: Math.floor(currentSeconds),
          transcriptContext,
          notesSummary,
          lessonContext,
          turnstileToken,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.text,
          })),
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(
          `Unexpected response from Ask AI (${res.status}, ${contentType || "unknown"} at ${endpointUrl}). Try hard-refreshing (Ctrl+Shift+R).`
        );
      }

      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        usedAsks?: number;
        resetAt?: number | null;
      };

      if (!res.ok) {
        if (typeof data.usedAsks === "number") {
          persistLocalQuota(
            data.usedAsks,
            typeof data.resetAt === "number" ? data.resetAt : resetAt
          );
        }
        throw new Error(data.error || "Could not get an answer right now.");
      }

      const nextUsed =
        typeof data.usedAsks === "number" ? data.usedAsks : effectiveUsedAsks + 1;
      const nextReset =
        typeof data.resetAt === "number"
          ? data.resetAt
          : resetAt ?? Date.now() + 12 * 60 * 60 * 1000;
      persistLocalQuota(nextUsed, nextReset);

      setMessages((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.reply || "I couldn't generate an answer — try rephrasing.",
          timestamp,
          seconds: askedSeconds,
          tutorMode: effectiveMode,
        },
      ]);
      triggerReaction("eureka", "Aha! Save it to Notes if it clicked.", 3600);
    } catch (err) {
      triggerReaction("oops", "Oops — your ask wasn't counted. Try once more!", 3800);
      setError(
        err instanceof Error ? err.message : "Could not reach Ask AI. Please try again."
      );
    } finally {
      setLoading(false);
      // Turnstile tokens are single-use — always reset so the next question gets a fresh token
      turnstileRef.current?.reset();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(prompt);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendQuestion(prompt);
    }
  };

  const copyText = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    triggerReaction("celebrate", "Copied! Keep the momentum rolling.", 2600);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const saveAnswer = (id: string, text: string, tag?: string, sec?: number) => {
    const summary = text.length > 260 ? `${text.slice(0, 260).trim()}…` : text;
    onSaveAnswerToNotes(summary, tag || timestamp, sec);
    setSavedId(id);
    triggerReaction("notes", "Saved right into your Notes Library!", 3200);
    window.setTimeout(() => setSavedId(null), 1800);
  };

  const modeBasePose: MascotPose =
    tutorMode === "eli5"
      ? "eureka"
      : tutorMode === "quiz"
        ? "celebrate"
        : tutorMode === "debug"
          ? "search"
          : tutorMode === "steps"
            ? "notes"
            : "study";

  // Live contextual reaction priority: loading > typing > transient event > error > studying context
  const livePose: MascotPose = loading
    ? "think"
    : transientReaction
      ? transientReaction.pose
      : error
        ? "oops"
        : prompt.trim().length > 0
          ? "listen"
          : modeBasePose;

  const contextualIdleLine = (() => {
    if (latestQuizScore) {
      return `Latest quiz: ${latestQuizScore}. Want to unpack any missed question?`;
    }
    if (notesCount > 0) {
      return `I see ${notesCount} saved note${notesCount === 1 ? "" : "s"} — want to connect or test them?`;
    }
    if (snapsCount > 0) {
      return `Nice frame snap${snapsCount === 1 ? "" : "s"}! Ask me what's happening at ${timestamp || "00:00"}.`;
    }
    if (currentSeconds >= 120) {
      return `We're at ${timestamp || "02:00"} — pause anytime and ask what feels fuzzy.`;
    }
    return MODE_WELCOME_LINES[tutorMode];
  })();

  const liveLine = loading
    ? "Thinking through this moment for you…"
    : transientReaction
      ? transientReaction.message
      : error
        ? "Hmm, hit a snag — your ask wasn't counted."
        : prompt.trim().length > 0
          ? "I'm listening closely — hit Enter when ready!"
          : contextualIdleLine;

  const guestBlocked = !user && guestTrialUsed;
  const resolvedTopicTitle =
    activeTopicTitle.trim() ||
    (videoTitle.length > 38 ? `${videoTitle.slice(0, 36).trim()}…` : videoTitle);
  const resolvedTopicSummary =
    activeTopicSummary.trim() ||
    `Exploring key concepts from ${videoChannel} at ${timestamp || "00:00"} — ask Doo anytime without switching tabs.`;
  const resolvedThumb =
    thumbnailUrl || `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
  const shortHeroTopic =
    resolvedTopicTitle.length > 26
      ? `${resolvedTopicTitle.slice(0, 24).trim()}…`
      : resolvedTopicTitle;
  const useLiveReactionLottie = Boolean(
    loading || transientReaction || error || prompt.trim().length > 0
  );

  const heroQuickActions: Array<{
    label: string;
    prompt: string;
    mode: TutorModeId;
    icon: "hint" | "simple" | "quiz" | "gap";
  }> = [
    {
      label: "Give me a hint",
      prompt: `Give me a gentle Socratic hint to understand "${resolvedTopicTitle}" (${timestamp || "00:00"}). Focus on the core idea without spoiling everything.`,
      mode: "guide",
      icon: "hint",
    },
    {
      label: "Explain this simply",
      prompt: `Explain "${resolvedTopicTitle}" simply with one concrete everyday analogy, then link it back to the lesson.`,
      mode: "eli5",
      icon: "simple",
    },
    {
      label: "Test my understanding",
      prompt: `Test my understanding of "${resolvedTopicTitle}" with 1 sharp conceptual multiple-choice question.`,
      mode: "quiz",
      icon: "quiz",
    },
    {
      label: "Find my knowledge gap",
      prompt: `What is the most common misconception or hidden knowledge gap students hit in "${resolvedTopicTitle}"?`,
      mode: "debug",
      icon: "gap",
    },
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-gradient-to-b from-[#FDFBF6] via-[#FAF6EE] to-[#FDFBF7]">
      {/* Subtle Top Row: Clear (when chatting) + Warm Right-Aligned Quota Pill */}
      <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-1">
        <div className="flex items-center gap-1.5">
          {messages.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setError(null);
              }}
              aria-label="Back to Doo companion view"
              className="inline-flex items-center gap-1 rounded-full border border-[#EAE2D2] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5E584C] transition hover:bg-[#F5F0E5] hover:text-[#141517]"
            >
              <RotateCcw className="h-3 w-3" />
              New chat
            </button>
          ) : (
            <span />
          )}
        </div>

        {!user ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11.5px] font-bold shadow-[0_4px_12px_-6px_rgba(180,128,36,0.3)] ${
              guestBlocked
                ? "border-[#E6C584]/70 bg-[#FCE8BE] text-[#5C410D]"
                : "border-[#E6C584]/60 bg-[#FCF0D5] text-[#5C410D]"
            }`}
          >
            <Zap className="h-3.5 w-3.5 fill-[#DF9E32] text-[#C5821A]" />
            {guestBlocked ? "Trial ask used" : "1 free trial ask"}
          </span>
        ) : (
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11.5px] font-bold tabular-nums shadow-[0_4px_12px_-6px_rgba(180,128,36,0.3)] ${
              remainingAsks === 0
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-[#E6C584]/65 bg-[#FCF0D5] text-[#4E3710]"
            }`}
          >
            <Zap className="h-3.5 w-3.5 fill-[#DF9E32] text-[#C5821A]" />
            {remainingAsks === 0 && resetAt
              ? `0/${MAX_ASKS_PER_USER} · resets in ${formatResetCountdown(resetAt)}`
              : `${remainingAsks}/${MAX_ASKS_PER_USER} asks left · 12h reset`}
          </span>
        )}
      </div>

      {/* Tutor Mode Selector (shown cleanly during active conversation) */}
      {messages.length > 0 && (
        <div className="border-b border-black/[0.06] bg-white/75 px-3 py-2">
          <div
            role="tablist"
            aria-label="Doo teaching mode"
            className="qd-slim-scroll flex items-center gap-1 overflow-x-auto pb-0.5"
          >
            {TUTOR_MODES.map((m) => {
              const active = m.id === tutorMode;
              return (
                <button
                  key={m.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => handleSelectMode(m.id)}
                  title={m.hint}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-bold transition ${
                    active
                      ? `${m.accentBg} ${m.accentText} ${m.accentBorder} shadow-2xs`
                      : "border-transparent bg-[#F5F2EB] text-[#575B63] hover:bg-[#EDE8DD] hover:text-[#141517]"
                  }`}
                >
                  <TutorModeIcon id={m.id} className="h-3 w-3 shrink-0" />
                  <span>{m.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Persistent Companion Presence Bar (visible during active chats so Doo stays alive!) */}
      {messages.length > 0 && (
        <div
          className={`flex items-center gap-3 border-b border-black/[0.06] px-3.5 py-2.5 transition-colors duration-300 ${activeMode.accentBg}/45`}
        >
          <button
            type="button"
            onClick={handleTapDoo}
            title="Tap Doo for a study boost"
            className="relative shrink-0 rounded-2xl bg-white/85 p-1 shadow-2xs ring-1 ring-black/[0.05] transition hover:scale-105 active:scale-95"
          >
            <StudyMascot pose={livePose} size={60} />
            <span
              aria-hidden="true"
              className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-white ${
                loading
                  ? "bg-[#E5AE4E] qd-pulse-soft"
                  : prompt.trim()
                    ? "bg-[#3B82F6]"
                    : "bg-[#22C55E]"
              }`}
            />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-extrabold text-[#141517]">
                Doo · {loading ? "Thinking" : prompt.trim() ? "Listening" : "Studying with you"}
              </span>
              <span className="rounded-full bg-white/85 px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums text-[#575B63]">
                {timestamp || "00:00"}
              </span>
              {notesCount > 0 && (
                <span className="rounded-full bg-[#DCF2EB] px-1.5 py-0.5 text-[9.5px] font-bold text-[#156950]">
                  {notesCount} note{notesCount === 1 ? "" : "s"}
                </span>
              )}
              {(lessonContext?.activeConceptTitle || transcriptContext.trim()) && (
                <span className="rounded-full bg-[#FCE8BE] px-1.5 py-0.5 text-[9.5px] font-bold text-[#6D4E15]">
                  {transcriptContext.trim() ? "Transcript + Brief" : "Context grounded"}
                </span>
              )}
            </div>
            <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-[#3D372C]">
              {liveLine}
            </p>
          </div>
        </div>
      )}

      {/* Main Content Area: Reference Welcome Layout OR Active Conversation */}
      <div
        ref={scrollRef}
        className="qd-slim-scroll flex-1 space-y-3 overflow-y-auto px-4 pt-2 pb-4"
      >
        {messages.length === 0 ? (
          <div className="flex flex-col gap-4 pt-1">
            {/* Hero Row: Large 3D Doo with Open Book (left) + White Speech Bubble (right) */}
            <div className="relative grid grid-cols-[minmax(140px,0.95fr)_minmax(0,1.05fr)] items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleTapDoo}
                aria-label="Interact with Doo"
                title="Tap Doo for a study reaction!"
                className="group relative flex min-h-[168px] items-center justify-center transition duration-200 hover:scale-[1.03] active:scale-[0.98]"
              >
                {useLiveReactionLottie ? (
                  <StudyMascot pose={livePose} size={156} />
                ) : (
                  <img
                    src="/images/doo-tutor-hero.png"
                    alt="Doo, your quiet baby owl study tutor sitting behind an open book"
                    className="qd-mascot-float h-auto w-full max-w-[168px] select-none object-contain drop-shadow-[0_14px_24px_rgba(148,108,42,0.14)]"
                    draggable={false}
                  />
                )}
              </button>

              <div className="relative flex flex-col items-start">
                <div className="relative w-full rounded-[20px] border border-[#EFE7D8] bg-white px-4 py-3.5 shadow-[0_12px_28px_-16px_rgba(40,30,18,0.2)]">
                  {/* Speech bubble left pointer */}
                  <span
                    aria-hidden="true"
                    className="absolute top-1/2 -left-2 h-3.5 w-3.5 -translate-y-1/2 rotate-45 border-b border-l border-[#EFE7D8] bg-white"
                  />
                  {useLiveReactionLottie ? (
                    <p className="text-[12.5px] font-bold leading-snug text-[#1E1C18]">
                      {liveLine}
                    </p>
                  ) : (
                    <>
                      <p className="text-[15px] font-extrabold leading-tight tracking-[-0.02em] text-[#181714]">
                        Hey! I&apos;m Doo! <span aria-hidden="true">👋</span>
                      </p>
                      <p className="mt-1 text-[12.5px] leading-[1.4] text-[#4E4A42]">
                        Let&apos;s understand{" "}
                        <strong className="font-semibold text-[#1E1C18]">
                          {shortHeroTopic}
                        </strong>{" "}
                        together.
                      </p>
                    </>
                  )}
                </div>

                {/* Delicate hand-drawn amber loop arrow pointing toward Doo */}
                <svg
                  viewBox="0 0 64 38"
                  fill="none"
                  aria-hidden="true"
                  className="mt-1 ml-1 h-8 w-14 text-[#E7BE73]"
                >
                  <path
                    d="M54 6C42 8 28 18 32 25C35 30 42 25 38 19C34 14 21 20 8 28"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M14 22L7 29L16 30"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
            </div>

            {/* Current Topic Card with Video Thumbnail */}
            <div className="flex items-center gap-3.5 rounded-[22px] border border-[#EFE7D8] bg-white p-4 shadow-[0_10px_28px_-18px_rgba(36,28,18,0.18)]">
              <div className="min-w-0 flex-1">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#7A715F]">
                  <span className="h-2 w-2 rounded-full bg-[#E3B15B]" aria-hidden="true" />
                  <span>Current Topic</span>
                  <span>·</span>
                  <span className="tabular-nums font-bold text-[#6E6554]">
                    {timestamp || "00:00"}
                  </span>
                </p>
                <h3 className="mt-1 line-clamp-1 text-[16px] font-extrabold leading-snug tracking-[-0.02em] text-[#181714]">
                  {resolvedTopicTitle}
                </h3>
                <p className="mt-1 line-clamp-2 text-[12px] leading-[1.45] text-[#575248]">
                  {resolvedTopicSummary}
                </p>
              </div>

              <div className="h-[68px] w-[96px] shrink-0 overflow-hidden rounded-xl bg-[#1C1E24] ring-1 ring-black/[0.06]">
                <img
                  src={resolvedThumb}
                  alt={resolvedTopicTitle}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Try asking me: 2x2 Pill Grid */}
            <div>
              <p className="mb-2.5 text-[13px] font-bold text-[#25231E]">
                Try asking me:
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {heroQuickActions.map((item) => {
                  const Icon =
                    item.icon === "hint"
                      ? Lightbulb
                      : item.icon === "simple"
                        ? BookOpen
                        : item.icon === "quiz"
                          ? CheckCircle2
                          : BarChart3;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      disabled={
                        (user ? remainingAsks <= 0 : guestBlocked) || loading
                      }
                      onClick={() => void sendQuestion(item.prompt, item.mode)}
                      className="flex items-center justify-center gap-2 rounded-full border border-[#ECE4D6] bg-white px-3.5 py-2.5 text-[12px] font-semibold text-[#2B2822] shadow-[0_4px_14px_-10px_rgba(32,26,18,0.2)] transition hover:-translate-y-0.5 hover:border-[#DFB86B] hover:bg-[#FCF7EC] disabled:opacity-50"
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0 text-[#5C5444]" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-3.5 py-2 text-[11.5px] leading-snug text-red-700">
                {error}
              </div>
            )}
          </div>
        ) : (
          messages.map((msg, msgIdx) =>
            msg.role === "user" ? (
              <div key={msg.id} className="flex flex-col items-end">
                <div className="max-w-[88%] rounded-2xl rounded-tr-sm bg-[#141517] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-white shadow-2xs">
                  {msg.text}
                </div>
                {msg.timestamp && (
                  <button
                    type="button"
                    onClick={() => onSeekTo?.(msg.seconds ?? 0)}
                    className="mt-1 pr-1 text-[10px] font-semibold tabular-nums text-[#3A78C9] hover:underline"
                  >
                    Jump to {msg.timestamp}
                  </button>
                )}
              </div>
            ) : (
              <div key={msg.id} className="space-y-1.5">
              <div
                className="rounded-2xl rounded-tl-sm border border-black/[0.06] bg-[#FAF8F4] p-3.5 shadow-2xs"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FCE8BE] text-[#9E650E]">
                      <Sparkles className="h-3 w-3" />
                    </span>
                    <span className="text-[11px] font-bold text-[#141517]">Doo Tutor</span>
                  </div>
                  {msg.tutorMode && (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9.5px] font-bold ${
                        getTutorMode(msg.tutorMode).accentBg
                      } ${getTutorMode(msg.tutorMode).accentText} ${
                        getTutorMode(msg.tutorMode).accentBorder
                      }`}
                    >
                      <TutorModeIcon id={msg.tutorMode} className="h-2.5 w-2.5" />
                      {getTutorMode(msg.tutorMode).badgeLabel}
                    </span>
                  )}
                </div>

                <FormattedAiText text={msg.text} />

                <div className="mt-2.5 flex items-center gap-1 border-t border-black/[0.05] pt-2">
                  <button
                    type="button"
                    onClick={() => copyText(msg.id, msg.text)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold text-[#5E626B] transition hover:bg-black/[0.05] hover:text-[#141517]"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => saveAnswer(msg.id, msg.text, msg.timestamp, msg.seconds)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10.5px] font-semibold text-[#5E626B] transition hover:bg-[#FCE8BE]/70 hover:text-[#141517]"
                  >
                    {savedId === msg.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        Saved to notes
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="h-3 w-3" />
                        Save to notes
                      </>
                    )}
                  </button>
                </div>
              </div>
              {msgIdx === messages.length - 1 && !loading && remainingAsks > 0 && user && (
                <div className="flex flex-wrap gap-1.5 pl-1 pt-0.5">
                  {[
                    { label: "Worked example", prompt: "Show one tiny worked example of that.", mode: "steps" as TutorModeId },
                    { label: "Simpler analogy", prompt: "Explain that even more simply with a different analogy.", mode: "eli5" as TutorModeId },
                    { label: "Quiz me on this", prompt: "Quiz me with 1 sharp question on what you just explained.", mode: "quiz" as TutorModeId },
                  ].map((fu) => (
                    <button
                      key={fu.label}
                      type="button"
                      onClick={() => void sendQuestion(fu.prompt, fu.mode)}
                      className="rounded-full border border-[#E6C584]/60 bg-white px-2.5 py-1 text-[10.5px] font-semibold text-[#5C410D] transition hover:bg-[#FCE8BE]"
                    >
                      {fu.label}
                    </button>
                  ))}
                </div>
              )}
              </div>
            )
          )
        )}

        {loading && (
          <div className="flex items-center gap-3 rounded-2xl rounded-tl-sm border border-[#E6C584]/55 bg-[#FDF6E6] px-3.5 py-2.5 text-[12px] text-[#5B4112]">
            <StudyMascot pose="think" size={58} className="shrink-0" />
            <div className="min-w-0">
              <p className="font-bold text-[#4A340E]">Doo is thinking…</p>
              <p className="text-[11px] text-[#6E5933]">
                Connecting this to {timestamp || "the lesson"}
              </p>
            </div>
            <Loader2 className="ml-auto h-4 w-4 shrink-0 animate-spin text-[#C98216]" />
          </div>
        )}

        {messages.length > 0 && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] leading-snug text-red-700">
            {error}
          </div>
        )}
      </div>

      {/* Composer OR Post-Trial Google Sign-In Card */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-[#EFE7D8] bg-[#FAF4E8]/80 p-3"
      >
        {guestBlocked ? (
          <div className="qd-pop space-y-2.5 rounded-2xl border border-[#E6C584]/60 bg-[#FDF6E6] p-3.5 text-center">
            <div className="flex items-center justify-center gap-2.5">
              <StudyMascot pose="key" size={48} className="shrink-0" />
              <div className="text-left">
                <p className="text-[12.5px] font-extrabold text-[#141517]">
                  Loved that? Keep going free!
                </p>
                <p className="text-[11px] leading-snug text-[#57492E]">
                  Sign in with Google for <strong>5 full AI asks</strong>, Teach Doo X-Rays &amp; cloud-synced streaks.
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-4 py-2.5 text-[12.5px] font-semibold text-white transition hover:bg-[#2A2C31] disabled:opacity-60"
            >
              {signingIn ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white">
                  <GoogleIcon className="h-3 w-3" />
                </span>
              )}
              Continue with Google
            </button>
            <p className="text-[10.5px] text-[#6B5B3B]">
              <Lock className="mr-1 inline h-3 w-3" />
              <Link href="/login" className="underline">
                Use email &amp; password
              </Link>
            </p>
            {authError && (
              <p className="rounded-lg bg-red-50 px-2.5 py-1 text-[11px] text-red-700">
                {authError}
              </p>
            )}
          </div>
        ) : remainingAsks <= 0 ? (
          <div className="flex items-center gap-3 rounded-2xl bg-[#FAF6EE] px-3.5 py-2.5 text-[12px] text-[#4E4638]">
            <StudyMascot pose="sleep" size={50} className="shrink-0" />
            <p>
              <strong className="text-[#141517]">
                All 5 asks used — resets in {formatResetCountdown(resetAt)}.
              </strong>{" "}
              Keep taking notes, snapping frames, and reviewing cards anytime.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {requiresTurnstile && (
              <div className="flex justify-center">
                <TurnstileWidget
                  ref={turnstileRef}
                  action="ask_ai"
                  onTokenChange={setTurnstileToken}
                  size="flexible"
                  theme={darkMode ? "dark" : "light"}
                  className="w-full"
                />
              </div>
            )}
            <div className="flex items-center gap-2 rounded-full border border-[#E9DFCD] bg-white py-1.5 pl-3.5 pr-1.5 shadow-[0_8px_22px_-12px_rgba(32,26,18,0.18)] transition focus-within:border-[#DFB15B] focus-within:ring-2 focus-within:ring-[#FCE8BE]">
              <Sparkles
                className="h-4.5 w-4.5 shrink-0 text-[#D89A2E]"
                aria-hidden="true"
              />
              <textarea
                rows={1}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading}
                placeholder={
                  requiresTurnstile && !turnstileToken
                    ? "Verify above, then ask Doo…"
                    : "Ask Doo anything about this lesson..."
                }
                aria-label="Ask Doo anything about this lesson"
                className="max-h-20 min-h-[22px] flex-1 resize-none bg-transparent py-1 text-[13px] leading-snug text-[#1E1C18] placeholder:text-[#8E877A] focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !prompt.trim() || (requiresTurnstile && !turnstileToken)}
                aria-label="Send question"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#ECC16F] to-[#C88E2E] text-white shadow-[0_6px_16px_-6px_rgba(180,122,22,0.7)] transition hover:scale-105 hover:brightness-105 disabled:opacity-45"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
