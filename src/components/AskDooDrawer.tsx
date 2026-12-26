"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Send, Sparkles, X } from "lucide-react";
import { StudyMascot } from "./StudyMascot";
import { TurnstileWidget, type TurnstileHandle } from "./TurnstileWidget";
import { useAuth } from "./AuthProvider";

interface DrawerMsg {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const FOCUS_PROMPTS = [
  "Break my goal into 1 tiny first step",
  "Explain a tricky idea in this topic simply",
  "Quiz me with 1 quick question",
];

export function AskDooDrawer({
  open,
  topic,
  goal,
  onClose,
}: {
  open: boolean;
  topic: string;
  goal: string;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<DrawerMsg[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<TurnstileHandle | null>(null);
  const requiresTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY);
  const endpointUrl = process.env.NEXT_PUBLIC_ASK_API_URL || "/api/ask";

  if (!open) return null;

  const send = async (raw: string) => {
    const question = raw.trim();
    if (!question || loading) return;
    if (requiresTurnstile && !turnstileToken) {
      setError("Please complete the quick verification check below first.");
      return;
    }

    setError(null);
    const userMsg: DrawerMsg = { id: crypto.randomUUID(), role: "user", text: question };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const contextualTitle = `${topic} — Focus Session (${goal.slice(0, 60)})`;

      if (!user) {
        const res = await fetch(`${endpointUrl.replace(/\/+$/, "")}/guest-ask`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            tutorMode: "guide",
            videoTitle: contextualTitle,
            videoChannel: "QuietDesk Focus Room",
            timestamp: "Focus",
            turnstileToken,
          }),
        });
        const data = (await res.json()) as { reply?: string; error?: string };
        if (!res.ok) throw new Error(data.error || "Could not reach Doo right now.");
        setMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: "assistant", text: data.reply || "" },
        ]);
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
          tutorMode: "guide",
          question,
          videoId: "focus-session",
          videoTitle: contextualTitle,
          videoChannel: "QuietDesk Focus Room",
          timestamp: "Focus",
          currentSeconds: 0,
          turnstileToken,
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            content: m.text,
          })),
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Could not reach Doo right now.");
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "assistant", text: data.reply || "" },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not reach Doo right now.");
    } finally {
      setLoading(false);
      turnstileRef.current?.reset();
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Ask Doo"
      className="fixed right-4 bottom-4 z-50 flex w-[calc(100%-32px)] max-w-[380px] max-h-[78vh] flex-col overflow-hidden rounded-[26px] border border-[#E5DEC9] bg-[#FCFBF7] shadow-[0_24px_60px_-20px_rgba(32,26,18,0.28)] sm:right-6 sm:bottom-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#EAE3D3] bg-[#F7F3EA] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <StudyMascot pose="think" size={38} className="shrink-0" />
          <div>
            <p className="text-[13px] font-bold tracking-tight text-[#1E1D1A]">Ask Doo</p>
            <p className="max-w-[200px] truncate text-[11px] text-[#6F6A5E]">
              {topic} · Quiet tutor
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Ask Doo"
          className="flex h-8 w-8 items-center justify-center rounded-full text-[#6B665A] transition hover:bg-black/[0.05] hover:text-[#1E1D1A]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Messages */}
      <div className="qd-slim-scroll flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {messages.length === 0 ? (
          <div className="space-y-3 text-center">
            <p className="text-[12.5px] leading-relaxed text-[#5E5A4F]">
              Stuck mid-session? Ask a calm question without leaving your focus desk.
            </p>
            <div className="flex flex-col gap-1.5">
              {FOCUS_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={loading || (requiresTurnstile && !turnstileToken)}
                  onClick={() => void send(p)}
                  className="rounded-2xl border border-[#E5DEC9] bg-white px-3.5 py-2 text-left text-[12px] font-medium text-[#3A362D] transition hover:border-[#C99A3B] hover:bg-[#FBF6EA] disabled:opacity-50"
                >
                  <Sparkles className="mr-1.5 inline h-3 w-3 text-[#B98524]" />
                  {p}
                </button>
              ))}
            </div>
            {!user && (
              <p className="pt-1 text-[11px] text-[#7A7466]">
                1 free trial ask ·{" "}
                <Link href="/login" className="font-semibold underline underline-offset-2">
                  Sign in
                </Link>{" "}
                for 5 full asks.
              </p>
            )}
          </div>
        ) : (
          messages.map((m) =>
            m.role === "user" ? (
              <div
                key={m.id}
                className="ml-auto max-w-[86%] rounded-2xl rounded-tr-sm bg-[#23211C] px-3.5 py-2 text-[12.5px] leading-relaxed text-[#FCFBF7]"
              >
                {m.text}
              </div>
            ) : (
              <div
                key={m.id}
                className="max-w-[92%] whitespace-pre-wrap rounded-2xl rounded-tl-sm border border-[#E8E1D0] bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#2D2A24]"
              >
                {m.text.replace(/\*\*/g, "")}
              </div>
            )
          )
        )}

        {loading && (
          <div className="flex items-center gap-2 text-[12px] text-[#6E6758]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B98524]" />
            Doo is thinking quietly…
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-[11.5px] text-red-700">
            {error}
          </p>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send(input);
        }}
        className="space-y-2 border-t border-[#EAE3D3] bg-white p-3"
      >
        {requiresTurnstile && (
          <TurnstileWidget
            ref={turnstileRef}
            action="ask_ai"
            onTokenChange={setTurnstileToken}
            size="flexible"
            theme="light"
            className="w-full"
          />
        )}
        <div className="flex items-center gap-2 rounded-full border border-[#E2DAC8] bg-[#FAF8F4] px-3.5 py-1.5 focus-within:border-[#C99A3B] focus-within:bg-white">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a quick question…"
            aria-label="Ask Doo a question"
            className="min-w-0 flex-1 bg-transparent text-[12.5px] text-[#1E1D1A] placeholder:text-[#8E887B] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim() || (requiresTurnstile && !turnstileToken)}
            aria-label="Send question"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#23211C] text-[#FCFBF7] transition hover:bg-[#3A3730] disabled:opacity-40"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
