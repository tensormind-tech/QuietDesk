import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy Policy — QuietDesk",
  description:
    "How QuietDesk handles local browser storage, frame captures, YouTube embeds, and privacy as a hackathon project built for ConstructEd 2026.",
};

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#141517]">
      <header className="border-b border-black/[0.06] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1000px] items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2 font-bold text-[#141517]">
            <LotusLogo className="h-6 w-7" />
            <span className="text-[18px] tracking-tight">QuietDesk</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-4 py-1.5 text-xs font-semibold text-[#141517] transition hover:bg-[#F3F0E8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[820px] flex-1 px-5 py-12 sm:px-8">
        <span className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12px] font-semibold text-[#47310B]">
          <ShieldCheck className="h-3.5 w-3.5 text-[#C98216]" />
          Last updated: December 2026
        </span>

        <h1 className="mt-4 text-[34px] font-extrabold tracking-[-0.03em] text-[#141517] sm:text-[42px]">
          Privacy Policy
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#4F535C]">
          QuietDesk is a student hackathon project built for{" "}
          <strong className="text-[#141517]">ConstructEd 2026</strong> (hosted by LeapOn on
          Devpost). This page explains plainly what data QuietDesk touches and how your privacy
          is handled.
        </p>

        <div className="mt-8 space-y-6 rounded-[24px] border border-black/[0.06] bg-white p-6 text-[14.5px] leading-relaxed text-[#353941] shadow-xs sm:p-8">
          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">1. Local-First Storage</h2>
            <p className="mt-2">
              QuietDesk does not require an account or login. Your timestamped notes and study
              preferences are saved locally in your browser using{" "}
              <code className="rounded bg-[#F4F1EA] px-1.5 py-0.5 text-[13px]">
                localStorage
              </code>{" "}
              (and <code className="rounded bg-[#F4F1EA] px-1.5 py-0.5 text-[13px]">IndexedDB</code>{" "}
              when storing local snapshots). We do not maintain a user database or sell personal
              information. Clearing your browser&apos;s site data removes everything immediately.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">
              2. Screen &amp; Frame Captures
            </h2>
            <p className="mt-2">
              When frame capture is used via the browser&apos;s Screen Capture API (
              <code className="rounded bg-[#F4F1EA] px-1.5 py-0.5 text-[13px]">
                getDisplayMedia
              </code>
              ), permission is requested explicitly by your browser for that session only.
              Captured frames are cropped locally inside your browser tab and are never stored
              on QuietDesk servers or shared in the background.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">
              3. Third-Party YouTube Embeds
            </h2>
            <p className="mt-2">
              Embedded lessons load through YouTube&apos;s Privacy-Enhanced Mode (
              <code className="rounded bg-[#F4F1EA] px-1.5 py-0.5 text-[13px]">
                youtube-nocookie.com
              </code>
              ). Interacting with an embedded YouTube player connects directly to Google/YouTube
              servers and is governed by the{" "}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#141517] underline decoration-[#E0A13B] underline-offset-2"
              >
                Google Privacy Policy
              </a>{" "}
              and{" "}
              <a
                href="https://www.youtube.com/t/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#141517] underline decoration-[#E0A13B] underline-offset-2"
              >
                YouTube Terms of Service
              </a>
              .
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">4. AI Tutor Questions</h2>
            <p className="mt-2">
              In the current preview build, the landing-page and Study Room AI chat responses
              run locally without sending your messages externally. When you connect a live AI
              provider API key (e.g., Gemini or OpenAI), only the question, transcript excerpt,
              and optional image you explicitly submit are sent to that provider under its own
              privacy policy. Avoid pasting sensitive or private personal data into AI prompts.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">5. Changes &amp; Contact</h2>
            <p className="mt-2">
              Because QuietDesk is an actively evolving hackathon submission, this policy may be
              updated alongside new features. For feedback, questions, or creator/copyright
              requests, reach out via{" "}
              <Link
                href="/contact"
                className="font-medium text-[#141517] underline decoration-[#E0A13B] underline-offset-2"
              >
                Contact Developer
              </Link>
              .
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
