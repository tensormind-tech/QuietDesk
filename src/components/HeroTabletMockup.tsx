"use client";

import React, { useRef, useState } from "react";
import {
  Bell,
  BookOpen,
  Camera,
  Check,
  Clock,
  Copy,
  Flame,
  HelpCircle,
  Home,
  LayoutGrid,
  Maximize2,
  NotebookPen,
  Play,
  Pause,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Volume2,
} from "lucide-react";
import { LotusLogo } from "./LotusLogo";
import { StudyMascot } from "./StudyMascot";

type DockTab = "notes" | "screenshots" | "hotspots" | "quiz";
type NavKey = "home" | "tracks" | "notes" | "history" | "settings";

interface ChatMsg {
  role: "user" | "assistant";
  text: string;
}

const SAMPLE_QA: Record<string, string> = {
  "why does x stay alive?":
    "Python saves 'x' inside a hidden closure cell on inner(). Even after make_multiplier returns, inner holds a reference to that cell — so calling double(5) still reads x = 2.",
  "give a real example":
    "Common uses: rate limiters, memoization caches, decorators (@timer), and event callbacks that remember configuration without global variables.",
};

export function HeroTabletMockup({
  onLaunchStudy,
}: {
  onLaunchStudy: (query?: string) => void;
}) {
  const [activeNav, setActiveNav] = useState<NavKey>("home");
  const [activeTab, setActiveTab] = useState<DockTab>("notes");
  const [isPlaying, setIsPlaying] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [searchValue, setSearchValue] = useState("");
  const [question, setQuestion] = useState("");
  const tiltRef = useRef<HTMLDivElement | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([
    { role: "user", text: "Explain this code step by step." },
    {
      role: "assistant",
      text: "This code defines a closure, which remembers the value of `x` even after the outer function ends...",
    },
  ]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      e.pointerType !== "mouse" ||
      !tiltRef.current ||
      (typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    ) {
      return;
    }
    const rect = tiltRef.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    tiltRef.current.style.transform = `perspective(1600px) rotateY(${(-8 + px * 7).toFixed(2)}deg) rotateX(${(2 - py * 5.5).toFixed(2)}deg) rotateZ(-0.4deg)`;
  };

  const handlePointerLeave = () => {
    if (!tiltRef.current) return;
    tiltRef.current.style.transform = "";
  };

  const handleCopy = (text: string, idx: number) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedIdx(idx);
    window.setTimeout(() => setCopiedIdx(null), 1500);
  };

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    const reply =
      SAMPLE_QA[key] ??
      "Great question — at 8:24 the inner function captures `x` from its enclosing scope. In the live Study Room, QuietDesk sends both this frame and the last 2 minutes of transcript to the AI tutor.";
    setMessages((prev) => [
      ...prev,
      { role: "user", text: trimmed },
      { role: "assistant", text: reply },
    ]);
    setQuestion("");
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onLaunchStudy(searchValue.trim() || undefined);
  };

  return (
    <div
      className="relative mx-auto w-full max-w-[660px]"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Subtle amber sparkle ticks near upper-right edge matching reference */}
      <div
        aria-hidden="true"
        className="qd-hero-chip-fast pointer-events-none absolute -top-5 -right-3 z-20 hidden lg:block"
      >
        <svg
          viewBox="0 0 42 42"
          className="qd-float-delayed h-9 w-9 text-[#F5C56B]"
        >
          <path
            d="M10 24L18 8M20 26L34 15M25 32L37 29"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Tasteful floating Focus Shield badge on lower-left (faster parallax + gentle float) */}
      <div
        aria-hidden="true"
        className="qd-hero-chip-fast pointer-events-none absolute -bottom-5 -left-6 z-30 hidden xl:block"
      >
        <div className="qd-float-gentle flex items-center gap-2 rounded-2xl border border-white/85 bg-white/95 px-3 py-2 shadow-[0_14px_34px_-14px_rgba(20,21,23,0.28)] backdrop-blur-md">
          <StudyMascot pose="cheer" size={38} className="shrink-0" />
          <div className="pr-1">
            <p className="inline-flex items-center gap-1 text-[10.5px] font-extrabold text-[#1E6A31]">
              <ShieldCheck className="h-3 w-3" />
              Focus Shield
            </p>
            <p className="text-[10px] font-medium text-[#555961]">On-topic study only</p>
          </div>
        </div>
      </div>

      {/* Tablet stand shadow grounded on the sunlit desk */}
      <div
        className="pointer-events-none absolute -bottom-5 left-10 right-6 h-8 rounded-[50%] bg-[#3A3122]/15 blur-xl"
        aria-hidden="true"
      />
      {/* Tablet kickstand sliver on far right edge */}
      <div
        className="pointer-events-none absolute right-[-10px] bottom-2 hidden h-[52%] w-3 rounded-r-md bg-gradient-to-b from-[#D9DADF] via-[#BFC1C8] to-[#989BA4] shadow-md lg:block"
        style={{ transform: "skewY(-8deg)" }}
        aria-hidden="true"
      />

      {/* Outer crisp white tablet bezel */}
      <div
        ref={tiltRef}
        className="qd-tablet-frame qd-tablet-tilt-wrap relative rounded-[26px] border-[7px] border-[#FFFFFF] bg-[#FBFBF9] ring-1 ring-black/8"
      >
        {/* Inner App Window */}
        <div className="overflow-hidden rounded-[19px] bg-[#FAF9F6] text-[12px] text-[#1D1F24]">
          {/* Top app bar */}
          <div className="flex items-center gap-2 border-b border-black/[0.06] bg-white/95 px-3.5 py-2.5">
            {/* Subtle traffic lights */}
            <div className="hidden items-center gap-1 sm:flex" aria-hidden="true">
              <span className="h-2 w-2 rounded-full bg-[#F5C77E]" />
              <span className="h-2 w-2 rounded-full bg-[#E5E4DF]" />
              <span className="h-2 w-2 rounded-full bg-[#E5E4DF]" />
            </div>

            <div className="flex items-center gap-1.5 pl-0.5 pr-1 font-bold tracking-tight text-[#141517]">
              <LotusLogo className="h-4 w-5 text-[#141517]" />
              <span className="text-[11.5px]">QuietDesk</span>
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="mx-1 flex min-w-0 flex-1 items-center gap-1.5 rounded-full border border-black/[0.06] bg-[#F5F4F0] px-2.5 py-1 transition focus-within:border-[#E5B869] focus-within:bg-white"
            >
              <Search className="h-3 w-3 shrink-0 text-[#868A93]" />
              <input
                type="text"
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search for topics or paste a YouTube URL..."
                aria-label="Search for topics or paste a YouTube URL"
                className="w-full min-w-0 bg-transparent text-[10.5px] text-[#1D1F24] placeholder:text-[#8A8E97] focus:outline-none"
              />
            </form>

            <button
              type="button"
              aria-label="Notifications"
              className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#666A73] transition hover:bg-black/[0.05] sm:flex"
            >
              <Bell className="h-3 w-3" />
            </button>
            <div
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#24272E] text-[10px] font-semibold text-white"
              aria-hidden="true"
            >
              J
            </div>
          </div>

          {/* Body: Mini Sidebar + Player/Notes + Ask AI */}
          <div className="grid grid-cols-1 sm:grid-cols-[84px_minmax(0,1fr)_175px]">
            {/* Mini Sidebar */}
            <aside className="hidden flex-col gap-0.5 border-r border-black/[0.05] bg-[#F6F5F1]/90 p-2 sm:flex">
              {(
                [
                  { id: "home", label: "Home", icon: Home },
                  { id: "tracks", label: "Tracks", icon: LayoutGrid },
                  { id: "notes", label: "Notes", icon: NotebookPen },
                  { id: "history", label: "History", icon: Clock },
                  { id: "settings", label: "Settings", icon: Settings },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNav(item.id);
                      if (item.id === "notes") setActiveTab("notes");
                    }}
                    className={`flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-left text-[10px] font-medium transition ${
                      active
                        ? "bg-[#FCEAC6] font-semibold text-[#18191C] shadow-xs"
                        : "text-[#5D6169] hover:bg-black/[0.04]"
                    }`}
                  >
                    <Icon className="h-3 w-3 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </aside>

            {/* Center: Video Player + Dock Tabs */}
            <div className="flex min-w-0 flex-col gap-2.5 p-2.5">
              {/* Video Player Mock */}
              <div className="group relative aspect-video w-full overflow-hidden rounded-xl bg-[#14161D] shadow-sm">
                <img
                  src="/images/code-thumb.jpg"
                  alt="Python closure lesson playing inside QuietDesk"
                  className="h-full w-full object-cover opacity-95 transition duration-300 group-hover:scale-[1.015]"
                />
                {/* Subtle dark vignette */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15" />

                {/* Center Play/Pause trigger */}
                <button
                  type="button"
                  onClick={() => setIsPlaying((p) => !p)}
                  aria-label={isPlaying ? "Pause lesson preview" : "Play lesson preview"}
                  className="absolute left-1/2 top-1/2 flex h-9 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-xl bg-[#E12B2B] text-white shadow-lg transition hover:scale-105 hover:bg-[#CC2020]"
                >
                  {isPlaying ? (
                    <Pause className="h-4 w-4 fill-white" />
                  ) : (
                    <Play className="ml-0.5 h-4 w-4 fill-white" />
                  )}
                </button>

                {/* Minimal top tag when playing */}
                {isPlaying && (
                  <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[9px] font-medium text-white backdrop-blur-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                    Focus Mode On
                  </div>
                )}

                {/* Player timeline + controls */}
                <div className="absolute inset-x-0 bottom-0 px-2.5 pb-1.5 pt-4">
                  <div className="relative mb-1.5 h-[3px] w-full rounded-full bg-white/30">
                    <div
                      className={`h-full rounded-full bg-[#E12B2B] transition-all duration-500 ${
                        isPlaying ? "w-[48%]" : "w-[38%]"
                      }`}
                    />
                    {/* Hotspot amber dots */}
                    <span
                      title="Saved note at 04:12"
                      className="absolute top-1/2 left-[22%] h-1.5 w-1.5 -translate-y-1/2 rounded-full bg-[#F9C661] ring-1 ring-black/40"
                    />
                    <span
                      title="AI question at 08:24"
                      className="absolute top-1/2 left-[38%] h-2 w-2 -translate-y-1/2 rounded-full bg-[#F9C661] ring-2 ring-white"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[9px] font-medium text-white/90">
                    <div className="flex items-center gap-1.5">
                      <Play className="h-2.5 w-2.5 fill-white" />
                      <Volume2 className="h-2.5 w-2.5" />
                      <span className="tabular-nums">
                        {isPlaying ? "10:42" : "8:24"} / 22:17
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 opacity-85">
                      <span className="rounded border border-white/40 px-1 text-[7.5px] leading-tight">
                        CC
                      </span>
                      <Maximize2 className="h-2.5 w-2.5" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Tabs strip */}
              <div className="flex items-center gap-1 border-b border-black/[0.06] pb-1.5">
                {(
                  [
                    { id: "notes", label: "Notes", icon: NotebookPen },
                    { id: "screenshots", label: "Screenshots", icon: Camera },
                    { id: "hotspots", label: "Hotspots", icon: Flame },
                    { id: "quiz", label: "Quiz", icon: HelpCircle },
                  ] as const
                ).map((t) => {
                  const Icon = t.icon;
                  const isActive = activeTab === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setActiveTab(t.id)}
                      className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-[9.5px] font-semibold transition ${
                        isActive
                          ? "bg-[#FCEAC6] text-[#141517]"
                          : "text-[#6A6E77] hover:bg-black/[0.04] hover:text-[#141517]"
                      }`}
                    >
                      <Icon className="h-2.5 w-2.5 shrink-0" />
                      <span>{t.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab Content */}
              <div className="min-h-[60px] rounded-xl border border-black/[0.05] bg-white p-2 shadow-xs">
                {activeTab === "notes" && (
                  <div className="flex items-start gap-2">
                    <div className="h-11 w-16 shrink-0 overflow-hidden rounded-md bg-[#14161D] ring-1 ring-black/10">
                      <img
                        src="/images/code-thumb.jpg"
                        alt="Captured frame at 08:24"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F3EFE6] px-1.5 py-0.5 text-[9px] font-semibold tabular-nums text-[#5A5446]">
                          <Clock className="h-2 w-2" />
                          08:24
                        </span>
                        <span className="truncate text-[9px] font-medium text-[#8B8F98]">
                          closures.py
                        </span>
                      </div>
                      <p className="text-[10px] font-medium leading-snug text-[#272A30]">
                        This is how closures work in Python!
                      </p>
                    </div>
                  </div>
                )}

                {activeTab === "screenshots" && (
                  <div className="flex items-center gap-2">
                    <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md ring-1 ring-[#F4B44E]/40">
                      <img
                        src="/images/code-thumb.jpg"
                        alt="Python closure snapshot"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute bottom-0.5 right-0.5 rounded bg-black/75 px-1 text-[7.5px] font-semibold text-white">
                        08:24
                      </span>
                    </div>
                    <div className="min-w-0 text-[9.5px] leading-snug text-[#545861]">
                      <p className="font-semibold text-[#18191C]">1 frame captured</p>
                      <p className="truncate">Cropped locally from player via Snap.</p>
                    </div>
                  </div>
                )}

                {activeTab === "hotspots" && (
                  <div className="space-y-1 text-[9.5px]">
                    <div className="flex items-center justify-between rounded-md bg-[#FDF6E7] px-2 py-1">
                      <span className="font-semibold text-[#18191C]">04:12 · Nested scope</span>
                      <span className="text-[#9E6B14]">1 note</span>
                    </div>
                    <div className="flex items-center justify-between rounded-md bg-[#FDF6E7] px-2 py-1">
                      <span className="font-semibold text-[#18191C]">08:24 · Closure cell</span>
                      <span className="text-[#9E6B14]">Snap + AI</span>
                    </div>
                  </div>
                )}

                {activeTab === "quiz" && (
                  <div className="space-y-1 text-[9.5px]">
                    <p className="font-semibold text-[#18191C]">
                      Q1 · At 08:24, what does `inner` retain?
                    </p>
                    <p className="text-[#5C6069]">
                      Targeted from your 2 paused confusion hotspots.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Ask AI Panel */}
            <div className="flex flex-col border-t border-black/[0.06] bg-white/95 p-2.5 sm:border-l sm:border-t-0">
              <div className="mb-2 flex items-center justify-between">
                <div className="flex items-center gap-1 font-bold text-[#141517]">
                  <Sparkles className="h-3 w-3 text-[#E59D28]" />
                  <span className="text-[10.5px]">Ask AI</span>
                </div>
                <BookOpen className="h-3 w-3 text-[#9296A0]" aria-hidden="true" />
              </div>

              <div className="qd-slim-scroll flex max-h-[168px] flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
                {messages.map((msg, idx) =>
                  msg.role === "user" ? (
                    <div
                      key={idx}
                      className="ml-auto max-w-[92%] rounded-xl rounded-tr-sm bg-[#F2F1ED] px-2.5 py-1.5 text-[9.5px] leading-snug text-[#25282E]"
                    >
                      {msg.text}
                    </div>
                  ) : (
                    <div
                      key={idx}
                      className="rounded-xl rounded-tl-sm border border-black/[0.05] bg-[#FAF8F3] px-2.5 py-2 text-[9.5px] leading-relaxed text-[#2D3037]"
                    >
                      <div className="flex items-start gap-1.5">
                        <span className="mt-0.5 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-[#FDE6B2] text-[#B87512]">
                          <Sparkles className="h-2 w-2" />
                        </span>
                        <p className="min-w-0 flex-1">{msg.text}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.text, idx)}
                        className="mt-1.5 ml-auto flex items-center gap-1 rounded px-1 py-0.5 text-[8.5px] font-medium text-[#6C7079] transition hover:bg-black/[0.05] hover:text-[#141517]"
                      >
                        {copiedIdx === idx ? (
                          <>
                            <Check className="h-2.5 w-2.5 text-emerald-600" />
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
                  )
                )}
              </div>

              <form
                onSubmit={handleAsk}
                className="mt-2 flex items-center gap-1 rounded-xl border border-black/[0.08] bg-[#FBFBF9] px-2 py-1.5 focus-within:border-[#E5B869]"
              >
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="Type your question..."
                  aria-label="Ask AI about the current video frame"
                  className="w-full min-w-0 bg-transparent text-[9.5px] text-[#1D1F24] placeholder:text-[#8E929B] focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Send question"
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-[#18191C] text-white transition hover:bg-[#2F3239]"
                >
                  <Send className="h-2.5 w-2.5" />
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
