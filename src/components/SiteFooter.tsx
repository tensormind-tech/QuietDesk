import Link from "next/link";
import { ArrowRight, Mail } from "lucide-react";
import { LotusLogo } from "./LotusLogo";

export function SiteFooter() {
  return (
    <footer className="border-t border-black/[0.07] bg-[#F5F2EC]/80 text-[#4E525B]">
      <div className="mx-auto w-full max-w-[1200px] px-5 pt-10 pb-8 sm:px-8 lg:px-10">
        {/* Top Footer Row */}
        <div className="grid grid-cols-1 gap-8 md:grid-cols-[1.5fr_1fr_1.2fr]">
          {/* Brand + Hackathon Credit */}
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[#141517] transition hover:opacity-80"
            >
              <LotusLogo className="h-6 w-7 text-[#141517]" />
              <span className="text-[18px] font-bold tracking-[-0.02em]">QuietDesk</span>
            </Link>
            <p className="mt-2.5 max-w-sm text-[13px] leading-relaxed text-[#575B63]">
              A distraction-free YouTube study workspace where you can watch, ask AI, snap
              frames, and revise in one tab.
            </p>
            <div className="mt-4 inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#D9982E]/25 bg-[#FCEBC8]/70 px-3 py-1.5 text-[12px] font-medium text-[#46310E]">
              <span>Hackathon project built for</span>
              <a
                href="https://constructed-2026.devpost.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#141517] underline decoration-[#D9982E] decoration-1 underline-offset-2 transition hover:opacity-75"
              >
                ConstructEd 2026
              </a>
              <span className="text-[#6B5427]">(LeapOn · Devpost)</span>
            </div>
          </div>

          {/* Product Links */}
          <div>
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#141517]">
              Explore
            </h2>
            <ul className="mt-3 space-y-2 text-[13px]">
              <li>
                <Link href="/#features" className="transition hover:text-[#141517]">
                  Features
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="transition hover:text-[#141517]">
                  How It Works
                </Link>
              </li>
              <li>
                <Link href="/#tracks" className="transition hover:text-[#141517]">
                  Starter Tracks
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="transition hover:text-[#141517]">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/feed" className="transition hover:text-[#141517]">
                  My Feed
                </Link>
              </li>
              <li>
                <Link href="/roadmap" className="transition hover:text-[#141517]">
                  Doo Roadmap
                </Link>
              </li>
              <li>
                <Link href="/onboarding" className="transition hover:text-[#141517]">
                  Personalize Topics
                </Link>
              </li>
              <li>
                <Link href="/login" className="transition hover:text-[#141517]">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/study" className="transition hover:text-[#141517]">
                  Open Study Room
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Third-Party Links */}
          <div>
            <h2 className="text-[12px] font-bold uppercase tracking-wider text-[#141517]">
              Legal &amp; Credits
            </h2>
            <ul className="mt-3 space-y-2 text-[13px]">
              <li className="pb-1">
                <Link
                  href="/contact"
                  className="group inline-flex items-center gap-2.5 rounded-2xl border border-[#D9982E]/45 bg-[#FDF3DC] px-3.5 py-2.5 text-[#141517] shadow-[0_1px_2px_rgba(217,152,46,0.12)] transition hover:-translate-y-0.5 hover:border-[#D9982E] hover:bg-[#FCE8BE]"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#141517] text-[#F8D072]">
                    <Mail className="h-3.5 w-3.5" />
                  </span>
                  <span className="min-w-0 leading-tight">
                    <span className="flex items-center gap-1 text-[13px] font-bold text-[#141517]">
                      Contact Developer
                      <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                    <span className="block text-[11px] font-medium text-[#6B5427]">
                      Feedback, bugs &amp; creator requests
                    </span>
                  </span>
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="transition hover:text-[#141517]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="transition hover:text-[#141517]">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/terms#youtube-content" className="transition hover:text-[#141517]">
                  Third-Party YouTube Content Terms
                </Link>
              </li>
              <li>
                <a
                  href="https://www.youtube.com/t/terms"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-[#141517]"
                >
                  YouTube Terms of Service
                </a>
              </li>
              <li>
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition hover:text-[#141517]"
                >
                  Google Privacy Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Attribution & Third-Party Notice Bar */}
        <div className="mt-8 border-t border-black/[0.07] pt-5">
          <p className="text-[11.5px] leading-relaxed text-[#62666F]">
            <strong className="font-semibold text-[#2E3036]">Third-Party Content Notice:</strong>{" "}
            QuietDesk embeds publicly available lessons via YouTube&apos;s official player
            (Privacy-Enhanced Mode) and does not host, download, or redistribute video files.
            All videos, thumbnails, audio, and trademarks remain the property of their
            respective creators and copyright holders. QuietDesk is an independent student
            hackathon project and is not affiliated with, endorsed by, or sponsored by YouTube
            or Google LLC. Use of embedded videos is subject to the{" "}
            <a
              href="https://www.youtube.com/t/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 transition hover:text-[#141517]"
            >
              YouTube Terms of Service
            </a>{" "}
            and{" "}
            <a
              href="https://policies.google.com/privacy"
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 transition hover:text-[#141517]"
            >
              Google Privacy Policy
            </a>
            . Feedback, bug reports, or creator/copyright requests?{" "}
            <Link
              href="/contact"
              className="font-medium text-[#2E3036] underline decoration-[#D9982E] underline-offset-2 transition hover:text-[#141517]"
            >
              Contact the developer
            </Link>
            .
          </p>

          <div className="mt-3 flex flex-col items-start justify-between gap-2 text-[12px] text-[#666A73] sm:flex-row sm:items-center">
            <p>© 2026 QuietDesk · Built for ConstructEd 2026 Hackathon.</p>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D9982E]/50 bg-[#FDF3DC] px-3 py-1 font-semibold text-[#3B2909] transition hover:border-[#D9982E] hover:bg-[#FCE8BE]"
              >
                <Mail className="h-3 w-3 text-[#C27D12]" />
                Contact Developer
              </Link>
              <Link href="/privacy" className="transition hover:text-[#141517]">
                Privacy Policy
              </Link>
              <Link href="/terms" className="transition hover:text-[#141517]">
                Terms &amp; Conditions
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
