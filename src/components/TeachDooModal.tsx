"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  Mic,
  MicOff,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { StudyMascot } from "./StudyMascot";
import { GoogleIcon } from "./GoogleIcon";
import { TurnstileWidget, type TurnstileHandle } from "./TurnstileWidget";
import { formatAuthError, useAuth } from "./AuthProvider";
import type { ConceptNode } from "@/data/conceptGraphs";
import { saveFeynmanAttempt, type FeynmanXray } from "@/lib/feynmanStore";
import { playCorrectSound, playVictorySound, playWrongSound } from "@/lib/quizAudio";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionLike;

export function TeachDooModal({
  open,
  node,
  videoId,
  videoTitle,
  videoChannel,
  transcriptContext,
  existingXray,
  darkMode = false,
  onClose,
  onGraded,
}: {
  open: boolean;
  node: ConceptNode | null;
  videoId: string;
  videoTitle: string;
  videoChannel: string;
  transcriptContext: string;
  existingXray: FeynmanXray | null;
  darkMode?: boolean;
  onClose: () => void;
  onGraded: () => void;
}) {
  const { user, signInWithGoogle } = useAuth();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const turnstileRef = useRef<TurnstileHandle | null>(null);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);

  const [explanation, setExplanation] = useState("");
  const [xray, setXray] = useState<FeynmanXray | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [listening, setListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);

  const endpointUrl = process.env.NEXT_PUBLIC_ASK_API_URL || "/api/ask";
  const requiresTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const w = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && node) {
      setXray(existingXray);
      setExplanation("");
      setError(null);
      if (!dlg.open) {
        dlg.showModal();
      }
    } else if (dlg.open) {
      try {
        recogRef.current?.stop();
      } catch {}
      setListening(false);
      dlg.close();
    }
  }, [open, node, existingXray]);

  // Fallback click-outside light-dismiss for browsers without closedby="any"
  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    if (e.target === dialogRef.current) {
      onClose();
    }
  };

  const toggleVoice = () => {
    if (!speechSupported) return;
    if (listening && recogRef.current) {
      try {
        recogRef.current.stop();
      } catch {}
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: SpeechCtor;
      webkitSpeechRecognition?: SpeechCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    try {
      const recog = new Ctor();
      recog.lang = "en-US";
      recog.continuous = true;
      recog.interimResults = false;
      recog.onresult = (event) => {
        let spoken = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            spoken += `${event.results[i][0].transcript} `;
          }
        }
        if (spoken.trim()) {
          setExplanation((prev) =>
            `${prev}${prev && !prev.endsWith(" ") ? " " : ""}${spoken.trim()}`.slice(0, 1200)
          );
        }
      };
      recog.onerror = () => setListening(false);
      recog.onend = () => setListening(false);
      recogRef.current = recog;
      recog.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!node || !user || loading) return;
    if (explanation.trim().length < 10) {
      setError("Write or speak at least a sentence explaining it in your own words.");
      return;
    }
    if (requiresTurnstile && !turnstileToken) {
      setError("Please complete the Cloudflare check first.");
      return;
    }

    setError(null);
    setLoading(true);
    if (listening) {
      try {
        recogRef.current?.stop();
      } catch {}
      setListening(false);
    }

    try {
      const idToken = await user.getIdToken();
      const res = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          mode: "feynman",
          videoTitle,
          videoChannel,
          conceptLabel: node.label,
          dooQuestion: node.dooQuestion,
          explanation: explanation.trim(),
          transcriptContext,
          turnstileToken,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(`Unexpected response (${res.status}). Please try again.`);
      }

      const data = (await res.json()) as { xray?: FeynmanXray; error?: string };
      if (!res.ok || !data.xray) {
        throw new Error(data.error || "Could not grade your explanation right now.");
      }

      setXray(data.xray);
      saveFeynmanAttempt({
        videoId,
        conceptId: node.id,
        conceptLabel: node.label,
        explanation: explanation.trim(),
        xray: data.xray,
      });
      if (data.xray.score >= 75) playVictorySound();
      else if (data.xray.score >= 45) playCorrectSound();
      else playWrongSound();
      onGraded();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not run Concept X-Ray.");
    } finally {
      setLoading(false);
      turnstileRef.current?.reset();
    }
  };

  if (!node) return null;

  const score = xray?.score ?? 0;
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);
  const ringColor = score >= 75 ? "#22A06B" : score >= 45 ? "#E89B2D" : "#DC4C41";

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      className="qd-dialog m-auto w-[calc(100%-24px)] max-w-[560px] rounded-[26px] border border-black/[0.08] bg-white p-0 text-[#141517] shadow-2xl"
    >
      <div className="max-h-[88vh] overflow-y-auto p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <StudyMascot
              pose={xray ? (score >= 75 ? "eureka" : score >= 45 ? "think" : "oops") : "listen"}
              size={78}
              className="shrink-0"
            />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8BE] px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#6B4408]">
                <Sparkles className="h-3 w-3 text-[#C98216]" />
                Feynman Mirror · Teach Doo
              </span>
              <h2 className="mt-1 text-[19px] font-extrabold tracking-tight text-[#141517]">
                {node.label}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Teach Doo dialog"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/[0.1] bg-[#FAF8F4] text-[#555961] transition hover:bg-[#EFECE5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Doo's Curious Classmate Prompt */}
        <div className="mt-4 rounded-2xl border border-[#E6C584]/55 bg-[#FDF6E6] px-4 py-3 text-[13.5px] leading-relaxed text-[#3B2B10]">
          <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
            Doo is confused — explain it to them:
          </p>
          <p className="mt-1 font-semibold">&ldquo;{node.dooQuestion.replace(/`/g, "")}&rdquo;</p>
        </div>

        {/* X-Ray Result OR Input Form */}
        {xray ? (
          <div className="qd-pop mt-4 space-y-3.5">
            {/* Intuition Score Row */}
            <div className="flex items-center gap-4 rounded-2xl border border-black/[0.06] bg-[#FAF8F4] p-4">
              <div className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center">
                <svg viewBox="0 0 84 84" className="h-full w-full -rotate-90">
                  <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    fill="none"
                    stroke="rgba(20,21,23,0.08)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="42"
                    cy="42"
                    r={radius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset] duration-700"
                  />
                </svg>
                <span className="absolute text-[20px] font-extrabold tabular-nums text-[#141517]">
                  {score}
                </span>
              </div>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#7A7E87]">
                  Concept X-Ray · Intuition Score
                </p>
                <h3 className="mt-0.5 text-[16px] font-extrabold text-[#141517]">
                  {score >= 75
                    ? "Deep intuition — node mastered!"
                    : score >= 45
                      ? "Solid start — one link to sharpen"
                      : "Great try — gap diagnosed!"}
                </h3>
                <p className="mt-0.5 text-[12px] text-[#52565E]">{xray.encouragement}</p>
              </div>
            </div>

            {/* Nailed Concepts */}
            {xray.nailed.length > 0 && (
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E6A31]">
                  What You Nailed
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {xray.nailed.map((item, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1 rounded-full bg-[#E7F4EA] px-2.5 py-1 text-[11.5px] font-semibold text-[#186A3B]"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Misconception Quote Card */}
            {xray.misconception && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12px] text-red-900">
                <p className="flex items-center gap-1 font-extrabold uppercase tracking-wider text-[10.5px] text-red-700">
                  <AlertCircle className="h-3.5 w-3.5" />
                  Misconception X-Ray
                </p>
                {xray.misconception.quote && (
                  <p className="mt-1 italic opacity-90">
                    &ldquo;{xray.misconception.quote}&rdquo;
                  </p>
                )}
                <p className="mt-1 font-medium leading-relaxed">{xray.misconception.issue}</p>
              </div>
            )}

            {/* Missing Link */}
            {xray.missingLink && (
              <div className="rounded-xl border border-[#E6C584]/55 bg-[#FDF6E6] px-3.5 py-2.5 text-[12px] text-[#4E3A1C]">
                <strong className="font-extrabold">Missing link:</strong> {xray.missingLink}
              </div>
            )}

            {/* Socratic Probe */}
            <div className="rounded-xl border border-[#CFE2FA] bg-[#E2EEFC] px-3.5 py-2.5 text-[12.5px] text-[#1D4E89]">
              <p className="text-[10.5px] font-extrabold uppercase tracking-wider">
                Doo&apos;s Follow-Up Probe
              </p>
              <p className="mt-0.5 font-semibold">{xray.socraticProbe}</p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setXray(null);
                  setError(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.12] bg-white px-4 py-2 text-xs font-bold text-[#141517] transition hover:bg-[#F3EFE6]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Explain Again to Beat {score}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#141517] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#2A2C31]"
              >
                Back to Map
              </button>
            </div>
          </div>
        ) : !user ? (
          <div className="mt-4 space-y-3 rounded-2xl border border-black/[0.07] bg-[#FAF8F4] p-5 text-center">
            <p className="text-[13.5px] font-bold text-[#141517]">
              Sign in with Google to unlock live Feynman X-Rays
            </p>
            <p className="mx-auto max-w-sm text-[12px] leading-relaxed text-[#575B63]">
              Your explanation is graded live by AI to pinpoint exact misconceptions and update
              your Prerequisite Concept Map automatically.
            </p>
            <button
              type="button"
              disabled={signingIn}
              onClick={handleGoogleSignIn}
              className="mx-auto flex w-full max-w-[260px] items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#2A2C31] disabled:opacity-60"
            >
              {signingIn ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
                  <GoogleIcon className="h-3 w-3" />
                </span>
              )}
              Continue with Google
            </button>
            <p className="text-[11px] text-[#6B6F78]">
              <Lock className="mr-1 inline h-3 w-3" />
              <Link href="/login" className="underline">
                Or use email &amp; password
              </Link>
            </p>
            {error && (
              <p className="rounded-lg bg-red-50 px-3 py-1.5 text-[11.5px] text-red-700">
                {error}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label
                  htmlFor="teach-doo-input"
                  className="text-[12px] font-bold text-[#141517]"
                >
                  Teach it in your own words
                </label>
                {speechSupported && (
                  <button
                    type="button"
                    onClick={toggleVoice}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      listening
                        ? "bg-red-50 text-red-700 ring-1 ring-red-300"
                        : "bg-[#E2EEFC] text-[#1D4E89] hover:bg-[#CFE2FA]"
                    }`}
                  >
                    {listening ? (
                      <>
                        <MicOff className="h-3 w-3" />
                        Listening… Stop
                      </>
                    ) : (
                      <>
                        <Mic className="h-3 w-3" />
                        Speak Out Loud
                      </>
                    )}
                  </button>
                )}
              </div>
              <textarea
                id="teach-doo-input"
                rows={4}
                required
                minLength={10}
                maxLength={1200}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Type (or click Speak Out Loud) as if you're explaining this to a friend who just missed class…"
                className="w-full resize-none rounded-2xl border border-black/[0.12] bg-[#FAF8F4] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#141517] outline-none placeholder:text-[#8A8E97] focus:border-[#DF9E32] focus:bg-white focus:ring-2 focus:ring-[#FCE8BE]"
              />
              <div className="mt-1 flex items-center justify-between text-[10.5px] text-[#7A7E87]">
                <span>Uses 1 of your 5 free asks (resets every 12h)</span>
                <span className="tabular-nums">{explanation.length} / 1200</span>
              </div>
            </div>

            {requiresTurnstile && (
              <TurnstileWidget
                ref={turnstileRef}
                action="ask_ai"
                onTokenChange={setTurnstileToken}
                size="flexible"
                theme={darkMode ? "dark" : "light"}
                className="w-full"
              />
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11.5px] font-medium text-red-700"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={
                loading ||
                explanation.trim().length < 10 ||
                (requiresTurnstile && !turnstileToken)
              }
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-3 text-[13px] font-bold text-white shadow-sm transition hover:bg-[#2A2C31] disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Concept X-Ray…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#F8D072]" />
                  Run Live Concept X-Ray
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </dialog>
  );
}
