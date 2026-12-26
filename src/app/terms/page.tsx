import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Terms & Conditions — QuietDesk",
  description:
    "Terms of use, third-party YouTube content terms, creator credits, and ConstructEd 2026 hackathon notice for QuietDesk.",
};

export default function TermsPage() {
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
          <FileText className="h-3.5 w-3.5 text-[#C98216]" />
          Last updated: December 2026
        </span>

        <h1 className="mt-4 text-[34px] font-extrabold tracking-[-0.03em] text-[#141517] sm:text-[42px]">
          Terms &amp; Conditions
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-[#4F535C]">
          By accessing QuietDesk, you agree to the terms below — including our third-party
          YouTube content notice and hackathon prototype disclaimer.
        </p>

        <div className="mt-8 space-y-6 rounded-[24px] border border-black/[0.06] bg-white p-6 text-[14.5px] leading-relaxed text-[#353941] shadow-xs sm:p-8">
          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">
              1. Hackathon Project Notice
            </h2>
            <p className="mt-2">
              QuietDesk is a prototype educational web application created for the{" "}
              <a
                href="https://constructed-2026.devpost.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#141517] underline decoration-[#E0A13B] underline-offset-2"
              >
                ConstructEd 2026 Hackathon
              </a>{" "}
              (organized by LeapOn on Devpost). It is provided &ldquo;as is&rdquo; for
              educational and demonstration purposes without warranties of uninterrupted
              availability, completeness, or fitness for a particular purpose.
            </p>
          </section>

          <section id="youtube-content" className="scroll-mt-24">
            <h2 className="text-[18px] font-bold text-[#141517]">
              2. Third-Party YouTube Content Terms &amp; Attribution
            </h2>
            <ul className="mt-2.5 list-disc space-y-2 pl-5">
              <li>
                <strong className="text-[#141517]">No Affiliation:</strong> QuietDesk is not
                affiliated with, endorsed by, sponsored by, or operated by YouTube or Google
                LLC. &ldquo;YouTube&rdquo; and related marks are trademarks of Google LLC.
              </li>
              <li>
                <strong className="text-[#141517]">Official Embedding Only:</strong> Videos are
                streamed solely through YouTube&apos;s official embedded player (
                <code className="rounded bg-[#F4F1EA] px-1.5 py-0.5 text-[13px]">
                  youtube-nocookie.com
                </code>
                ). QuietDesk does <strong>not</strong> host, download, rip, copy, or
                redistribute video or audio files.
              </li>
              <li>
                <strong className="text-[#141517]">Creator Ownership &amp; Credit:</strong> All
                rights, ownership, and credit for embedded videos, lesson audio, slides, and
                channel branding belong exclusively to their respective YouTube creators and
                copyright holders.
              </li>
              <li>
                <strong className="text-[#141517]">Governing Third-Party Terms:</strong> Your
                viewing of embedded YouTube content inside QuietDesk is subject to the{" "}
                <a
                  href="https://www.youtube.com/t/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#141517] underline decoration-[#E0A13B] underline-offset-2"
                >
                  YouTube Terms of Service
                </a>{" "}
                and{" "}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-[#141517] underline decoration-[#E0A13B] underline-offset-2"
                >
                  Google Privacy Policy
                </a>
                .
              </li>
              <li>
                <strong className="text-[#141517]">Personal Study Snapshots:</strong> Any
                screenshot taken via browser capture is strictly user-initiated and intended
                for personal, non-commercial study notes. Users are responsible for respecting
                creator copyrights and avoiding unauthorized redistribution.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">
              3. Your Notes &amp; Acceptable Use
            </h2>
            <p className="mt-2">
              You retain ownership of the personal notes you write and export in QuietDesk. You
              agree not to misuse the app to bypass copyright protections, circumvent YouTube
              player restrictions, or infringe upon the rights of content creators.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">
              4. AI-Generated Explanations
            </h2>
            <p className="mt-2">
              AI-assisted explanations and quiz prompts are provided to support deeper
              understanding and may occasionally contain errors. Always verify critical code,
              mathematical proofs, or exam facts against official documentation or the original
              educator&apos;s lesson.
            </p>
          </section>

          <section>
            <h2 className="text-[18px] font-bold text-[#141517]">5. Credits</h2>
            <p className="mt-2">
              Built with Next.js, Tailwind CSS, and Lucide icons. Video playback powered by
              YouTube embedded player. Decorative workspace imagery generated with AI for this
              hackathon prototype. All curated third-party tutorial credits belong to their
              original educators on YouTube.
            </p>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
