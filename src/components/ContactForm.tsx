"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send, ShieldCheck } from "lucide-react";
import { TurnstileWidget, type TurnstileHandle } from "./TurnstileWidget";
import { StudyMascot } from "./StudyMascot";
import { useAuth } from "./AuthProvider";

type ContactTopic = "general" | "bug" | "creator_copyright" | "suggestion";

const TOPIC_OPTIONS: { id: ContactTopic; label: string; hint: string }[] = [
  {
    id: "general",
    label: "General Feedback",
    hint: "Questions or comments about QuietDesk.",
  },
  {
    id: "bug",
    label: "Bug or Issue",
    hint: "Something didn't work as expected.",
  },
  {
    id: "creator_copyright",
    label: "Creator / Copyright",
    hint: "Attribution, embed removal, or ownership request.",
  },
  {
    id: "suggestion",
    label: "Feature Idea",
    hint: "Suggest a track, lesson, or improvement.",
  },
];

const MESSAGE_MAX = 2500;

export function ContactForm() {
  const { user } = useAuth();
  const [topic, setTopic] = useState<ContactTopic>("general");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [relatedUrl, setRelatedUrl] = useState("");
  const [message, setMessage] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{ id: string } | null>(null);

  const turnstileRef = useRef<TurnstileHandle | null>(null);
  const requiresTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY);

  const baseApiUrl = (process.env.NEXT_PUBLIC_ASK_API_URL || "").replace(/\/+$/, "");
  const contactUrl = baseApiUrl ? `${baseApiUrl}/contact` : "/api/contact";

  useEffect(() => {
    if (user?.displayName && !name) {
      setName(user.displayName);
    }
    if (user?.email && !email) {
      setEmail(user.email);
    }
    // Only prefill once when auth state resolves
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (requiresTurnstile && !turnstileToken) {
      setError("Please complete the Cloudflare verification check before sending.");
      return;
    }

    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 10) {
      setError("Please share at least 10 characters so we can understand how to help.");
      return;
    }

    setSubmitting(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (user) {
        try {
          const idToken = await user.getIdToken();
          headers.Authorization = `Bearer ${idToken}`;
        } catch {
          // Proceed as guest if token refresh fails
        }
      }

      const res = await fetch(contactUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          relatedUrl: relatedUrl.trim(),
          message: trimmedMessage,
          turnstileToken,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        throw new Error(`Unexpected response (${res.status}). Please try again.`);
      }

      const data = (await res.json()) as {
        ok?: boolean;
        id?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not send your message right now.");
      }

      setReceipt({ id: data.id || "received" });
      setMessage("");
      setRelatedUrl("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please retry in a moment."
      );
    } finally {
      setSubmitting(false);
      turnstileRef.current?.reset();
    }
  };

  if (receipt) {
    return (
      <div
        role="status"
        className="flex flex-col items-center rounded-[24px] border border-[#E6C584]/55 bg-gradient-to-b from-[#FDF6E6] to-white p-8 text-center shadow-xs sm:p-10"
      >
        <StudyMascot pose="cheer" size={128} />
        <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#E8F4EB] px-3 py-1 text-[12px] font-bold text-[#1E6A31]">
          <CheckCircle2 className="h-3.5 w-3.5" />
          Message sent
        </span>
        <h2 className="mt-3 text-[24px] font-extrabold tracking-tight text-[#141517]">
          Thanks for reaching out!
        </h2>
        <p className="mt-2 max-w-md text-[14px] leading-relaxed text-[#4F535C]">
          Your note has been delivered to the QuietDesk developer. If you included a video
          or copyright request, we&apos;ll review it promptly and follow up at{" "}
          <strong className="text-[#141517]">{email || "your email"}</strong>.
        </p>
        <p className="mt-3 rounded-lg bg-[#F4F1EA] px-3 py-1 font-mono text-[11.5px] text-[#555961]">
          Ref: {receipt.id}
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setReceipt(null);
              setError(null);
            }}
            className="rounded-full border border-black/[0.12] bg-white px-5 py-2.5 text-[13px] font-semibold text-[#141517] transition hover:bg-[#F3EFE6]"
          >
            Send Another Message
          </button>
          <Link
            href="/"
            className="rounded-full bg-[#141517] px-5 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#2A2C31]"
          >
            Back to QuietDesk
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 rounded-[24px] border border-black/[0.06] bg-white p-6 shadow-xs sm:p-8"
      noValidate={false}
    >
      {/* Topic Selector */}
      <fieldset>
        <legend className="text-[13px] font-bold text-[#141517]">
          What is this about?
        </legend>
        <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {TOPIC_OPTIONS.map((opt) => {
            const active = topic === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setTopic(opt.id)}
                className={`rounded-2xl border px-3.5 py-3 text-left transition ${
                  active
                    ? "border-[#D9982E] bg-[#FDF5E3] text-[#141517] ring-1 ring-[#D9982E]/40"
                    : "border-black/[0.09] bg-[#FAF8F4] text-[#353941] hover:border-[#D9982E]/60 hover:bg-[#FDF8EC]"
                }`}
              >
                <span className="block text-[13px] font-bold">{opt.label}</span>
                <span className="mt-0.5 block text-[11.5px] leading-snug text-[#5D616A]">
                  {opt.hint}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Name + Email */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-[13px] font-bold text-[#141517]"
          >
            Your Name
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alex Rivera"
            className="mt-1.5 w-full rounded-xl border border-black/[0.12] bg-[#FAF8F4] px-3.5 py-2.5 text-[14px] text-[#141517] outline-none transition placeholder:text-[#8E929B] focus:border-[#D9982E] focus:bg-white focus:ring-2 focus:ring-[#D9982E]/20"
          />
        </div>
        <div>
          <label
            htmlFor="contact-email"
            className="block text-[13px] font-bold text-[#141517]"
          >
            Email Address
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-xl border border-black/[0.12] bg-[#FAF8F4] px-3.5 py-2.5 text-[14px] text-[#141517] outline-none transition placeholder:text-[#8E929B] focus:border-[#D9982E] focus:bg-white focus:ring-2 focus:ring-[#D9982E]/20"
          />
        </div>
      </div>

      {/* Related Video or Page URL */}
      <div>
        <label
          htmlFor="contact-url"
          className="block text-[13px] font-bold text-[#141517]"
        >
          Related Video or Page URL{" "}
          <span className="font-normal text-[#7A7E87]">(optional)</span>
        </label>
        <input
          id="contact-url"
          name="relatedUrl"
          type="url"
          maxLength={300}
          value={relatedUrl}
          onChange={(e) => setRelatedUrl(e.target.value)}
          placeholder="https://youtube.com/watch?v=... or https://quietdesk-2026.web.app/..."
          aria-describedby="contact-url-help"
          className="mt-1.5 w-full rounded-xl border border-black/[0.12] bg-[#FAF8F4] px-3.5 py-2.5 text-[14px] text-[#141517] outline-none transition placeholder:text-[#8E929B] focus:border-[#D9982E] focus:bg-white focus:ring-2 focus:ring-[#D9982E]/20"
        />
        <p id="contact-url-help" className="mt-1 text-[11.5px] text-[#6B6F78]">
          {topic === "creator_copyright"
            ? "Include the link to your video or channel so we can verify and act quickly."
            : "Helpful if your message refers to a specific YouTube lesson or page."}
        </p>
      </div>

      {/* Message */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="contact-message"
            className="block text-[13px] font-bold text-[#141517]"
          >
            Message
          </label>
          <span className="text-[11.5px] tabular-nums text-[#7A7E87]">
            {message.length} / {MESSAGE_MAX}
          </span>
        </div>
        <textarea
          id="contact-message"
          name="message"
          required
          minLength={10}
          maxLength={MESSAGE_MAX}
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            topic === "creator_copyright"
              ? "Please share details about your content, ownership, and whether you'd like attribution updated or the embed removed."
              : "Tell us what happened, what you'd like to share, or how we can help..."
          }
          className="mt-1.5 w-full resize-y rounded-xl border border-black/[0.12] bg-[#FAF8F4] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#141517] outline-none transition placeholder:text-[#8E929B] focus:border-[#D9982E] focus:bg-white focus:ring-2 focus:ring-[#D9982E]/20"
        />
      </div>

      {/* Cloudflare Turnstile Check */}
      {requiresTurnstile && (
        <div className="rounded-2xl border border-black/[0.07] bg-[#FAF8F4] p-4">
          <p className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold text-[#474B54]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#C98216]" />
            Quick Cloudflare check to prevent spam
          </p>
          <TurnstileWidget
            ref={turnstileRef}
            action="contact"
            onTokenChange={setTurnstileToken}
            size="flexible"
            className="w-full"
          />
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-[12.5px] font-medium text-red-700"
        >
          {error}
        </p>
      )}

      <div className="flex flex-col items-start justify-between gap-3 pt-1 sm:flex-row sm:items-center">
        <p className="text-[11.5px] text-[#6B6F78]">
          Messages are only used to respond to your request or review feedback.
        </p>
        <button
          type="submit"
          disabled={submitting || (requiresTurnstile && !turnstileToken)}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-6 py-3 text-[13.5px] font-semibold text-white shadow-xs transition hover:bg-[#2A2C31] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Sending…
            </>
          ) : (
            <>
              <Send className="h-4 w-4" />
              Send Message
            </>
          )}
        </button>
      </div>
    </form>
  );
}
