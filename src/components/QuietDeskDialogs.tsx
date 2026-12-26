"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Check,
  Code2,
  Download,
  FileCode2,
  Layers,
  Link2,
  Play,
  Sigma,
  Sparkles,
  X,
} from "lucide-react";

export const STARTER_TRACKS = [
  {
    id: "python",
    title: "Python",
    subtitle: "Closures, functions, OOP & real projects",
    lessons: 6,
    videoId: "kqtD5dpn9C8",
    icon: Code2,
  },
  {
    id: "dsa",
    title: "DSA",
    subtitle: "Arrays, trees, graphs & dynamic programming",
    lessons: 6,
    videoId: "8hly31xKli0",
    icon: Layers,
  },
  {
    id: "calculus",
    title: "Calculus & Math",
    subtitle: "Intuition-first derivatives, integrals & vectors",
    lessons: 5,
    videoId: "WUvTyaaNkzM",
    icon: Sigma,
  },
  {
    id: "webdev",
    title: "Web Dev",
    subtitle: "Modern HTML, CSS, React & Next.js patterns",
    lessons: 6,
    videoId: "SqcY0GlETPk",
    icon: FileCode2,
  },
] as const;

export function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
    if (url.hostname.includes("youtu.be")) {
      const id = url.pathname.replace("/", "").slice(0, 11);
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    const v = url.searchParams.get("v");
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const match = url.pathname.match(/\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  } catch {
    return null;
  }
  return null;
}

function useLightDismissFallback(ref: React.RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if ("closedBy" in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) dialog.close();
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, [ref]);
}

export function LaunchDialog({
  dialogRef,
  initialQuery = "",
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  initialQuery?: string;
}) {
  const router = useRouter();
  const [urlInput, setUrlInput] = useState(initialQuery);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialQuery) setUrlInput(initialQuery);
  }, [initialQuery]);

  useLightDismissFallback(dialogRef);

  const handleOpenUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(urlInput);
    if (!id) {
      setError("Paste a valid YouTube link (youtube.com/watch?v=... or youtu.be/...)");
      return;
    }
    setError(null);
    dialogRef.current?.close();
    router.push(`/study?v=${encodeURIComponent(id)}`);
  };

  const openTrack = (trackId: string, videoId: string) => {
    dialogRef.current?.close();
    router.push(`/study?track=${encodeURIComponent(trackId)}&v=${encodeURIComponent(videoId)}`);
  };

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="launch-dialog-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        setError(null);
      }}
      className="qd-dialog m-auto w-[min(92vw,580px)] rounded-[28px] border border-black/[0.08] bg-[#FAF8F4] p-0 text-[#141517] shadow-2xl"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-[#5B4011]">
              <Sparkles className="h-3 w-3 text-[#C98216]" />
              Zero signup required
            </span>
            <h1
              id="launch-dialog-title"
              className="mt-3 text-[24px] font-extrabold tracking-tight text-[#141517]"
            >
              Open Your QuietDesk
            </h1>
            <p className="mt-1 text-sm text-[#555961]">
              Paste any YouTube lecture link or jump into a curated starter track.
            </p>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Close modal"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#4A4E57] transition hover:bg-[#F1EFEA] hover:text-[#141517]"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>

        <form onSubmit={handleOpenUrl} className="mt-5">
          <label htmlFor="qd-url-input" className="sr-only">
            YouTube video URL
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="flex flex-1 items-center gap-2 rounded-full border border-black/[0.1] bg-white px-4 py-2.5 transition focus-within:border-[#DF9E32] focus-within:ring-2 focus-within:ring-[#FCE8BE]">
              <Link2 className="h-4 w-4 shrink-0 text-[#7A7E87]" />
              <input
                id="qd-url-input"
                type="text"
                autoFocus
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full min-w-0 bg-transparent text-sm text-[#141517] placeholder:text-[#8E929B] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2A2C31]"
            >
              Launch
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          {error && <p className="mt-2 pl-2 text-xs font-medium text-red-700">{error}</p>}
        </form>

        <div className="mt-6">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#727680]">
            Or choose a curated track
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {STARTER_TRACKS.map((track) => {
              const Icon = track.icon;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => openTrack(track.id, track.videoId)}
                  className="group flex items-start gap-3 rounded-2xl border border-black/[0.06] bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:border-[#E5B869] hover:shadow-md"
                >
                  <span className="qd-icon-well flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#1D1F24]">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5 text-sm font-bold text-[#141517]">
                      {track.title}
                      <span className="rounded-full bg-[#F3EFE6] px-1.5 py-0.5 text-[10px] font-semibold text-[#665C4B]">
                        {track.lessons} lessons
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-[#5C6069]">
                      {track.subtitle}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </dialog>
  );
}

const DEMO_STEPS = [
  {
    badge: "Step 1 · Focus",
    title: "Watch without rabbit holes",
    desc: "QuietDesk strips Shorts, recommendations, autoplay, and comments so your full attention stays on the lesson.",
    icon: Play,
  },
  {
    badge: "Step 2 · Capture",
    title: "Snap any code or slide frame",
    desc: "Pause on a confusing diagram or line of code and click Snap. QuietDesk crops the player region locally and tags it with the exact timestamp.",
    icon: Camera,
  },
  {
    badge: "Step 3 · Understand",
    title: "Ask AI with real video context",
    desc: "No more explaining the whole tutorial in another tab. Your question is paired with the captured frame and the surrounding transcript.",
    icon: Sparkles,
  },
  {
    badge: "Step 4 · Retain",
    title: "Revise hotspots & export Markdown",
    desc: "Click any timestamp chip to jump straight back to that second, test yourself with a 3-question check, and export clean .md notes.",
    icon: Download,
  },
];

export function DemoDialog({
  dialogRef,
  onStartLearning,
}: {
  dialogRef: React.RefObject<HTMLDialogElement | null>;
  onStartLearning: () => void;
}) {
  const [step, setStep] = useState(0);
  useLightDismissFallback(dialogRef);

  const current = DEMO_STEPS[step];
  const Icon = current.icon;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="demo-dialog-title"
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        setStep(0);
      }}
      className="qd-dialog m-auto w-[min(92vw,680px)] rounded-[28px] border border-black/[0.08] bg-[#FAF8F4] p-0 text-[#141517] shadow-2xl"
    >
      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-[#5B4011]">
              Interactive Walkthrough
            </span>
            <h1
              id="demo-dialog-title"
              className="mt-2.5 text-[24px] font-extrabold tracking-tight text-[#141517]"
            >
              See QuietDesk in Action
            </h1>
          </div>
          <form method="dialog">
            <button
              type="submit"
              aria-label="Close demo preview"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-black/[0.08] bg-white text-[#4A4E57] transition hover:bg-[#F1EFEA] hover:text-[#141517]"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Visual Preview Frame */}
        <div className="mt-5 overflow-hidden rounded-2xl border border-black/[0.08] bg-[#14161D] shadow-inner">
          <div className="relative aspect-[16/8.2] w-full">
            <img
              src="/images/code-thumb.jpg"
              alt="Python closure lesson preview"
              className="h-full w-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111318] via-[#111318]/45 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5 text-white sm:flex-row sm:items-end sm:justify-between">
              <div className="max-w-md">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FCE8BE] px-2.5 py-0.5 text-[11px] font-semibold text-[#4B340D]">
                  <Icon className="h-3 w-3" />
                  {current.badge}
                </span>
                <h2 className="mt-2 text-lg font-bold tracking-tight">{current.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-white/80">{current.desc}</p>
              </div>
              {step === 1 && (
                <div className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/25 backdrop-blur-sm">
                  <Check className="h-3.5 w-3.5 text-[#F9C661]" />
                  Frame saved · 08:24
                </div>
              )}
              {step === 2 && (
                <div className="shrink-0 rounded-xl bg-white px-3 py-2 text-[11px] font-medium text-[#1D1F24] shadow-md">
                  <span className="font-bold text-[#C98216]">AI:</span> `inner` remembers `x = 2`.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Step Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" role="group" aria-label="Demo steps">
            {DEMO_STEPS.map((item, idx) => (
              <button
                key={item.badge}
                type="button"
                onClick={() => setStep(idx)}
                aria-label={`View ${item.badge}`}
                className={`h-2 rounded-full transition-all ${
                  idx === step ? "w-8 bg-[#141517]" : "w-2 bg-black/15 hover:bg-black/30"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step < DEMO_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => s + 1)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2A2C31]"
              >
                Next step
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  dialogRef.current?.close();
                  onStartLearning();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#2A2C31]"
              >
                Try QuietDesk Now
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
