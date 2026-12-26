"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  CloudUpload,
  FileText,
  Layers,
  Link2,
  Menu,
  MessageCircleMore,
  Play,
  Sparkles,
  SquareCheck,
  X,
} from "lucide-react";
import { LotusLogo } from "./LotusLogo";
import { HeroTabletMockup } from "./HeroTabletMockup";
import { DemoDialog, LaunchDialog, STARTER_TRACKS } from "./QuietDeskDialogs";
import { SiteFooter } from "./SiteFooter";
import { useAuth } from "./AuthProvider";
import {
  fetchUserOnboardingPrefs,
  readLocalOnboardingPrefs,
  saveLocalOnboardingPrefs,
} from "@/lib/firebase";
import {
  HERO_VARIANTS,
  fetchAdaptiveHeroVariant,
  getPreviewHeroVariant,
  readStoredHeroVariant,
  recordHeroEvent,
  saveStoredHeroVariant,
  type HeroVariantId,
} from "@/lib/heroAb";

const FEATURES = [
  {
    title: "Distraction-Free Player",
    desc: "No Shorts. No comments. Just focused learning.",
    icon: Play,
    filled: false,
  },
  {
    title: "Snap & Ask",
    desc: "Capture & get instant explanations with AI.",
    icon: Sparkles,
    filled: false,
  },
  {
    title: "Timestamped Notes",
    desc: "Link your notes to exact moments in the video.",
    icon: FileText,
    filled: false,
  },
  {
    title: "Micro-Quiz",
    desc: "Test what you learned with targeted questions.",
    icon: SquareCheck,
    filled: false,
  },
  {
    title: "Export Anywhere",
    desc: "Get your notes as Markdown files.",
    icon: CloudUpload,
    filled: false,
  },
];

const HOW_IT_WORKS = [
  {
    step: 1,
    title: "Choose a Topic",
    desc: "Pick a curated track or paste a YouTube URL.",
    icon: Link2,
  },
  {
    step: 2,
    title: "Watch & Learn",
    desc: "Enjoy a clean, distraction-free study room.",
    icon: Play,
  },
  {
    step: 3,
    title: "Ask Anything",
    desc: "Get instant AI help with video context.",
    icon: MessageCircleMore,
  },
  {
    step: 4,
    title: "Review & Revise",
    desc: "Take quizzes and export your notes.",
    icon: SquareCheck,
  },
];

const FAQ_ITEMS = [
  {
    q: "How does screenshot capture work on YouTube videos?",
    a: "When you click Snap, QuietDesk uses your browser's built-in Screen Capture API (sharing the current tab once) and crops strictly to the video player bounds. Nothing is downloaded or ripped from YouTube, and Ctrl+V paste works as a fallback in any browser.",
  },
  {
    q: "Do I need an account to start using QuietDesk?",
    a: "No. Every curated track, timestamped note, and screenshot works immediately with local browser storage (zero login wall). You can export your notes as clean Markdown anytime.",
  },
  {
    q: "Does the AI actually know what the instructor just said?",
    a: "Yes — curated tracks come with time-sliced transcripts, and Snap & Ask pairs the recent ~2 minutes of context with your captured frame so answers stay tied to the exact slide or line of code.",
  },
  {
    q: "Can I study videos outside the starter tracks?",
    a: "Absolutely. Paste any YouTube video URL right from the launcher or top search bar to open it inside the same distraction-free QuietDesk study room.",
  },
];

export function LandingClient() {
  const { user, loading: authLoading } = useAuth();
  const launchRef = useRef<HTMLDialogElement | null>(null);
  const demoRef = useRef<HTMLDialogElement | null>(null);
  const [launchQuery, setLaunchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroVariant, setHeroVariant] = useState<HeroVariantId>("A");
  const [redirectingToFeed, setRedirectingToFeed] = useState(false);
  const heroVariantRef = useRef<HeroVariantId>("A");

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const bypassRedirect = params.get("landing") === "1";
    const preview = getPreviewHeroVariant();

    if (preview) {
      heroVariantRef.current = preview;
      setHeroVariant(preview);
      return;
    }

    if (authLoading) return;

    const startHeroAb = () => {
      const stored = readStoredHeroVariant();
      if (stored) {
        heroVariantRef.current = stored;
        setHeroVariant(stored);
        recordHeroEvent(stored, "impression");
        return;
      }

      void fetchAdaptiveHeroVariant().then((picked) => {
        if (cancelled) return;
        const chosen: HeroVariantId = picked ?? "A";
        heroVariantRef.current = chosen;
        setHeroVariant(chosen);
        saveStoredHeroVariant(chosen);
        recordHeroEvent(chosen, "impression");
      });
    };

    // Returning signed-in users who already completed onboarding go straight to /feed
    if (user && !bypassRedirect) {
      const localPrefs = readLocalOnboardingPrefs();
      if (localPrefs) {
        setRedirectingToFeed(true);
        window.location.replace("/feed");
        return;
      }

      void fetchUserOnboardingPrefs(user.uid).then((remotePrefs) => {
        if (cancelled) return;
        if (remotePrefs) {
          saveLocalOnboardingPrefs(remotePrefs);
          setRedirectingToFeed(true);
          window.location.replace("/feed");
          return;
        }
        startHeroAb();
      });
      return () => {
        cancelled = true;
      };
    }

    startHeroAb();

    return () => {
      cancelled = true;
    };
  }, [authLoading, user]);

  const trackEngage = useCallback(() => {
    recordHeroEvent(heroVariantRef.current, "engage");
  }, []);

  const trackCta = useCallback(() => {
    recordHeroEvent(heroVariantRef.current, "engage");
    recordHeroEvent(heroVariantRef.current, "cta");
  }, []);

  // Qualify engaged read when visitor stays >= 15s on visible tab AND scrolls >= 30%
  useEffect(() => {
    let timerDone = false;
    let scrolledEnough = false;

    const maybeEngage = () => {
      if (timerDone && scrolledEnough && document.visibilityState === "visible") {
        trackEngage();
      }
    };

    const timer = window.setTimeout(() => {
      timerDone = true;
      maybeEngage();
    }, 15_000);

    const onScroll = () => {
      const scrollable = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      if (window.scrollY / scrollable >= 0.3) {
        scrolledEnough = true;
        maybeEngage();
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [trackEngage]);

  const activeHero = HERO_VARIANTS[heroVariant];

  const openLaunch = (query?: string) => {
    trackEngage();
    setLaunchQuery(query ?? "");
    launchRef.current?.showModal();
  };

  const openDemo = () => {
    trackEngage();
    demoRef.current?.showModal();
  };

  if (redirectingToFeed) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F4] px-6 text-center text-[#141517]">
        <LotusLogo className="h-9 w-11 text-[#141517]" />
        <p className="mt-3 text-sm font-semibold text-[#4F535C]">Opening your feed…</p>
      </div>
    );
  }

  // Progressive fallback for browsers lacking native CSS scroll-driven animations
  useEffect(() => {
    if (typeof window === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const cleanups: Array<() => void> = [];

    if (!CSS.supports("animation-timeline", "scroll()")) {
      const progress = document.querySelector<HTMLElement>(".qd-scroll-progress");
      if (progress) {
        const onProgressScroll = () => {
          const scrollable = Math.max(
            document.documentElement.scrollHeight - window.innerHeight,
            1
          );
          const pct = Math.min(1, Math.max(0, window.scrollY / scrollable));
          progress.style.transform = `scaleX(${pct})`;
        };
        window.addEventListener("scroll", onProgressScroll, { passive: true });
        onProgressScroll();
        cleanups.push(() => window.removeEventListener("scroll", onProgressScroll));
      }
    }

    if (!CSS.supports("(animation-timeline: view()) and (animation-range: entry)")) {
      document.documentElement.classList.add("qd-fallback-ready");
      const targets = document.querySelectorAll<HTMLElement>(".qd-reveal, .qd-reveal-card");
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("qd-in-view");
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.12 }
      );
      targets.forEach((el) => observer.observe(el));

      // Lightweight parallax fallback for hero & banner background images
      const heroBg = document.querySelector<HTMLElement>(".qd-hero-bg-layer");
      const windowBgs = Array.from(document.querySelectorAll<HTMLElement>(".qd-window-bg"));
      const onParallaxScroll = () => {
        if (heroBg) {
          const y = Math.min(window.scrollY, 900);
          heroBg.style.transform = `translate3d(0, ${(y * 0.18).toFixed(1)}px, 0) scale(${(
            1.04 +
            y * 0.00008
          ).toFixed(4)})`;
        }
        for (const img of windowBgs) {
          const rect = img.parentElement?.getBoundingClientRect();
          if (!rect) continue;
          const total = window.innerHeight + rect.height;
          const pct = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / total));
          img.style.transform = `translate3d(0, ${((pct - 0.5) * 18).toFixed(2)}%, 0) scale(1.08)`;
        }
      };
      window.addEventListener("scroll", onParallaxScroll, { passive: true });
      onParallaxScroll();

      cleanups.push(() => {
        observer.disconnect();
        window.removeEventListener("scroll", onParallaxScroll);
        document.documentElement.classList.remove("qd-fallback-ready");
      });
    }

    return () => {
      for (const fn of cleanups) fn();
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#FAF8F4] text-[#141517]">
      {/* Sunlit Amber Scroll Progress Hairline */}
      <div className="qd-scroll-progress" aria-hidden="true" />

      {/* ===== HERO + NAVBAR WRAPPER (Full-bleed sunlit desk image with parallax) ===== */}
      <div className="qd-hero-parallax relative overflow-hidden">
        {/* Background LCP Image */}
        <img
          src="/images/hero-bg.jpg"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="qd-hero-bg-layer qd-parallax-img pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
        />
        {/* Soft ambient warm sunlit orb drifting subtly behind the desk */}
        <div
          aria-hidden="true"
          className="qd-hero-chip-fast pointer-events-none absolute top-16 right-[14%] h-64 w-64"
        >
          <div className="qd-float-gentle h-full w-full rounded-full bg-[#F9D99A]/30 blur-3xl" />
        </div>
        {/* Soft ivory top & bottom blends so text is crisp and transitions seamlessly into cream canvas */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAF8F4]/72 via-[#FAF8F4]/30 to-transparent"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#FAF8F4] via-[#FAF8F4]/75 to-transparent"
          aria-hidden="true"
        />

        {/* Navbar */}
        <header className="relative z-30 mx-auto flex w-full max-w-[1200px] items-center justify-between px-5 py-5 sm:px-8 lg:px-10">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-[#141517] transition hover:opacity-80"
          >
            <LotusLogo className="h-7 w-9 text-[#141517]" />
            <span className="text-[20px] font-bold tracking-[-0.02em]">QuietDesk</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-8 text-[14.5px] font-medium text-[#2E3036] md:flex"
          >
            <a href="#features" className="transition hover:text-[#141517]">
              Features
            </a>
            <a href="#how-it-works" className="transition hover:text-[#141517]">
              How It Works
            </a>
            <a href="#tracks" className="transition hover:text-[#141517]">
              Tracks
            </a>
            <a href="#faq" className="transition hover:text-[#141517]">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                href="/feed"
                className="hidden items-center gap-2 rounded-full bg-[#141517] py-1.5 pl-1.5 pr-4 text-[13.5px] font-semibold text-white shadow-sm transition hover:bg-[#2A2C31] sm:inline-flex"
              >
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-6.5 w-6.5 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-6.5 w-6.5 items-center justify-center rounded-full bg-[#FCE8BE] text-xs font-bold text-[#141517]">
                    {(user.displayName || user.email || "U").charAt(0).toUpperCase()}
                  </span>
                )}
                My Feed
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden rounded-full px-3.5 py-2 text-[13.5px] font-semibold text-[#2E3036] transition hover:bg-black/[0.05] hover:text-[#141517] sm:inline-flex"
                >
                  Log in
                </Link>
                <Link
                  href="/onboarding"
                  onClick={trackCta}
                  className="hidden items-center gap-2 rounded-full bg-[#141517] px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition hover:bg-[#2A2C31] sm:inline-flex"
                >
                  Start Learning Free
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </>
            )}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white/80 text-[#141517] backdrop-blur-sm md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="relative z-30 mx-5 mb-2 flex flex-col gap-1 rounded-2xl border border-black/[0.08] bg-white/95 p-3 shadow-lg backdrop-blur-md md:hidden"
          >
            {[
              { href: "#features", label: "Features" },
              { href: "#how-it-works", label: "How It Works" },
              { href: "#tracks", label: "Tracks" },
              { href: "#faq", label: "FAQ" },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#22242A] transition hover:bg-[#FAF6EE]"
              >
                {item.label}
              </a>
            ))}
            <Link
              href={user ? "/feed" : "/login"}
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#22242A] transition hover:bg-[#FAF6EE]"
            >
              {user ? "My Feed" : "Log in"}
            </Link>
            <Link
              href="/onboarding"
              onClick={() => {
                setMobileMenuOpen(false);
                trackCta();
              }}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Start Learning Free
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        )}

        {/* Hero Main Content */}
        <section className="relative z-20 mx-auto grid w-full max-w-[1200px] grid-cols-1 items-center gap-10 px-5 pt-6 pb-20 sm:px-8 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-6 lg:px-10 lg:pt-10 lg:pb-24">
          {/* Left Headline Column (scroll parallax outer + load fade-up inner) */}
          <div className="qd-hero-copy-layer">
          <div className="qd-fade-up max-w-[490px]">
            <div className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold text-[#3C2D12] shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-[#D68B19]" />
              The Ultimate YouTube Learning Companion
            </div>

            <h1
              data-hero-variant={heroVariant}
              className="mt-5 text-[46px] font-extrabold leading-[1.02] tracking-[-0.038em] text-[#141517] transition-opacity duration-200 sm:text-[60px] lg:text-[68px]"
            >
              {activeHero.line1}
              <br />
              {activeHero.line2Prefix}
              <span className="relative inline-block">
                {activeHero.line2Accent}
                {/* Hand-drawn warm amber brush underline */}
                <svg
                  viewBox="0 0 260 22"
                  fill="none"
                  className="pointer-events-none absolute -bottom-1 left-[-2%] h-[14px] w-[104%] sm:h-[18px]"
                  aria-hidden="true"
                >
                  <path
                    d="M4 13.5C58 5.5 148 3.2 256 10.5"
                    stroke="#F4B44E"
                    strokeWidth="6.5"
                    strokeLinecap="round"
                    className="qd-brush-draw"
                  />
                  <path
                    d="M34 18.5C94 14 176 12.2 232 15.5"
                    stroke="#F7CB7C"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    opacity="0.7"
                    className="qd-brush-draw"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-6 min-h-[52px] max-w-[420px] text-[17px] font-medium leading-[1.52] text-[#2F3238]">
              {activeHero.subtitle}
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <Link
                href="/onboarding"
                onClick={trackCta}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#141517] px-6 py-3.5 text-[14.5px] font-semibold text-white shadow-[0_8px_22px_-10px_rgba(20,21,23,0.75)] transition hover:-translate-y-0.5 hover:bg-[#27292E]"
              >
                Start Learning Free
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={openDemo}
                className="inline-flex items-center gap-2.5 rounded-full border border-[#141517]/20 bg-white/85 px-6 py-3.5 text-[14.5px] font-semibold text-[#141517] shadow-xs backdrop-blur-sm transition hover:-translate-y-0.5 hover:bg-white"
              >
                <Play className="h-3.5 w-3.5 fill-[#141517]" />
                Watch Demo
              </button>
            </div>

            {/* Avatar Stack (honest copy, matching visual aesthetic) */}
            <div className="mt-6 flex items-center gap-3">
              <div className="flex -space-x-2.5">
                {[
                  { src: "/images/avatar-1.jpg", alt: "Student portrait" },
                  { src: "/images/avatar-2.jpg", alt: "Student portrait" },
                  { src: "/images/avatar-3.jpg", alt: "Student portrait" },
                  { src: "/images/avatar-4.jpg", alt: "Student portrait" },
                ].map((avatar, i) => (
                  <img
                    key={avatar.src}
                    src={avatar.src}
                    alt={i === 0 ? "QuietDesk learners" : ""}
                    aria-hidden={i > 0}
                    className="h-8 w-8 rounded-full object-cover ring-2 ring-white shadow-xs"
                  />
                ))}
              </div>
              <span className="text-[12.5px] font-medium text-[#3D4047]">
                Built for focused self-learners worldwide
              </span>
            </div>
          </div>
          </div>

          {/* Right Interactive Tablet Column (scroll parallax outer + load fade-up inner) */}
          <div onPointerDown={trackEngage} className="qd-hero-tablet-layer relative lg:pl-2">
            <div className="qd-fade-up-delay-1">
              <HeroTabletMockup onLaunchStudy={openLaunch} />
            </div>
          </div>
        </section>
      </div>

      {/* ===== 5-COLUMN FEATURE STRIP (Overlapping sunlit desk horizon) ===== */}
      <section
        id="features"
        aria-label="Key features"
        className="qd-fade-up-delay-2 relative z-20 mx-auto -mt-12 w-full max-w-[1200px] scroll-mt-24 px-5 sm:px-8 lg:-mt-14 lg:px-10"
      >
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5 lg:gap-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <article
                key={feat.title}
                className="qd-glass-card flex flex-col items-center rounded-[20px] px-4 py-6 text-center transition duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-lg"
              >
                <div className="qd-icon-well flex h-12 w-12 items-center justify-center rounded-2xl text-[#1B1D21]">
                  <Icon className="h-5 w-5 stroke-[1.9]" />
                </div>
                <h2 className="mt-4 text-[14.5px] font-bold tracking-[-0.015em] text-[#141517]">
                  {feat.title}
                </h2>
                <p className="mt-1.5 text-[12.5px] leading-[1.45] text-[#575B63]">
                  {feat.desc}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* ===== HOW IT WORKS ===== */}
      <section
        id="how-it-works"
        className="mx-auto w-full max-w-[1200px] scroll-mt-20 px-5 pt-16 pb-12 sm:px-8 lg:px-10 lg:pt-20 lg:pb-14"
      >
        <div className="mx-auto max-w-xl text-center qd-reveal">
          <span className="qd-amber-badge inline-flex items-center rounded-full px-3.5 py-1 text-[12px] font-semibold text-[#3C2D12]">
            Simple. Powerful.
          </span>
          <h2 className="mt-3 text-[34px] font-extrabold tracking-[-0.03em] text-[#141517] sm:text-[40px]">
            How It Works
          </h2>
          <p className="mt-2 text-[15.5px] text-[#4C5058]">
            Turn any YouTube lesson into an interactive learning experience.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:gap-2">
          {HOW_IT_WORKS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <React.Fragment key={item.step}>
                <article
                  className={`qd-step-card qd-reveal-card qd-stagger-${idx + 1} relative flex flex-col items-center rounded-[20px] px-5 pt-7 pb-6 text-center transition duration-200 hover:-translate-y-1 hover:shadow-md`}
                >
                  <span
                    className="absolute top-3.5 left-3.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#FCE6B6] text-[12px] font-bold text-[#3D2C0F]"
                    aria-hidden="true"
                  >
                    {item.step}
                  </span>
                  <div className="flex h-11 w-11 items-center justify-center text-[#141517]">
                    <Icon className="h-7 w-7 stroke-[1.9]" />
                  </div>
                  <h3 className="mt-3 text-[15.5px] font-bold tracking-[-0.015em] text-[#141517]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[12.5px] leading-[1.45] text-[#575B63]">
                    {item.desc}
                  </p>
                </article>

                {idx < HOW_IT_WORKS.length - 1 && (
                  <div
                    className="hidden items-center justify-center text-[#5A5E66] lg:flex"
                    aria-hidden="true"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </section>

      {/* ===== DARK LOTUS STATS BANNER ===== */}
      <section
        aria-label="QuietDesk highlights"
        className="mx-auto w-full max-w-[1200px] px-5 pb-14 sm:px-8 lg:px-10 lg:pb-16"
      >
        <div className="qd-window-parallax relative overflow-hidden rounded-[26px] bg-[#161719] shadow-[0_24px_48px_-24px_rgba(20,21,23,0.45)]">
          <img
            src="/images/lotus-banner-bg.jpg"
            alt=""
            aria-hidden="true"
            loading="lazy"
            className="qd-window-bg qd-parallax-img pointer-events-none absolute -inset-y-[16%] inset-x-0 h-[132%] w-full object-cover object-[20%_54%] opacity-95"
          />
          {/* Gentle dark gradient scrim on right side for high text contrast */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-[#161719]/65 to-[#161719]/92"
            aria-hidden="true"
          />

          <div className="relative z-10 grid grid-cols-1 items-center gap-6 px-7 py-8 sm:px-10 md:grid-cols-[minmax(140px,0.7fr)_1.6fr_0.9fr] lg:min-h-[124px] lg:py-7">
            {/* Spacer to showcase the lotus flower cleanly */}
            <div className="hidden md:block" aria-hidden="true" />

            {/* 3 Clean Honest Stats */}
            <div className="grid grid-cols-3 divide-x divide-white/15">
              <div className="flex flex-col items-start gap-1 pr-3 sm:flex-row sm:items-center sm:gap-3 sm:pr-5">
                <Layers className="h-6 w-6 shrink-0 text-[#F4C465]" />
                <div>
                  <p className="text-[22px] font-extrabold leading-none tracking-tight text-white sm:text-[26px]">
                    4
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-white/70 sm:text-[12px]">
                    Curated Tracks
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start gap-1 px-3 sm:flex-row sm:items-center sm:gap-3 sm:px-5">
                <Play className="h-6 w-6 shrink-0 fill-[#F4C465] text-[#F4C465]" />
                <div>
                  <p className="text-[22px] font-extrabold leading-none tracking-tight text-white sm:text-[26px]">
                    0
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-white/70 sm:text-[12px]">
                    Distractions
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-start gap-1 pl-3 sm:flex-row sm:items-center sm:gap-3 sm:pl-5">
                <Sparkles className="h-6 w-6 shrink-0 text-[#F4C465]" />
                <div>
                  <p className="text-[22px] font-extrabold leading-none tracking-tight text-white sm:text-[26px]">
                    1-Click
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-white/70 sm:text-[12px]">
                    Snap &amp; Ask
                  </p>
                </div>
              </div>
            </div>

            {/* Handwritten tagline */}
            <div className="qd-window-float md:text-right">
              <p className="font-script relative inline-block -rotate-3 text-[28px] font-bold leading-[1.02] text-white sm:text-[31px]">
                Learn Smarter,
                <br />
                <span className="relative inline-block">
                  Not Harder.
                  <svg
                    viewBox="0 0 180 14"
                    fill="none"
                    className="pointer-events-none absolute -bottom-1 left-0 h-[10px] w-full"
                    aria-hidden="true"
                  >
                    <path
                      d="M4 9C52 3 122 2.5 176 7.5"
                      stroke="#F4B44E"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== CURATED TRACKS (Clean compact strip for nav #tracks) ===== */}
      <section
        id="tracks"
        className="mx-auto w-full max-w-[1200px] scroll-mt-20 px-5 pb-14 sm:px-8 lg:px-10 lg:pb-16"
      >
        <div className="qd-reveal flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <span className="qd-amber-badge inline-flex items-center rounded-full px-3.5 py-1 text-[12px] font-semibold text-[#3C2D12]">
              Ready-to-Study Paths
            </span>
            <h2 className="mt-2.5 text-[28px] font-extrabold tracking-[-0.025em] text-[#141517] sm:text-[34px]">
              Curated Starter Tracks
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openLaunch()}
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#141517] underline decoration-[#F4B44E] decoration-2 underline-offset-4 transition hover:opacity-75"
          >
            Or paste any YouTube URL
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {STARTER_TRACKS.map((track, idx) => {
            const Icon = track.icon;
            return (
              <Link
                key={track.id}
                href={`/study?track=${encodeURIComponent(track.id)}&v=${encodeURIComponent(track.videoId)}`}
                onClick={trackEngage}
                className={`qd-step-card qd-reveal-card qd-stagger-${idx + 1} group flex flex-col justify-between rounded-[20px] p-5 transition duration-200 hover:-translate-y-1 hover:border-[#E8BC70] hover:shadow-md`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="qd-icon-well flex h-10 w-10 items-center justify-center rounded-xl text-[#1B1D21]">
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="rounded-full bg-[#F3EFE6] px-2.5 py-0.5 text-[11px] font-semibold text-[#5E5443]">
                      {track.lessons} lessons
                    </span>
                  </div>
                  <h3 className="mt-4 text-[16px] font-bold tracking-[-0.015em] text-[#141517]">
                    {track.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#575B63]">
                    {track.subtitle}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#141517] transition group-hover:gap-2">
                  Open Study Room
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ===== BOTTOM WORKSPACE BANNER CTA (Exact sunlit desk composition) ===== */}
      <section
        aria-label="Start your workspace"
        className="mx-auto w-full max-w-[1200px] px-5 pb-14 sm:px-8 lg:px-10 lg:pb-16"
      >
        <div className="qd-window-parallax relative overflow-hidden rounded-[28px] border border-black/[0.05] shadow-[0_18px_48px_-24px_rgba(28,25,20,0.22)]">
          <img
            src="/images/workspace-cta-bg.jpg"
            alt="Sunlit wooden desk with Python, DSA, and Machine Learning books beside a lotus ceramic mug"
            loading="lazy"
            className="qd-window-bg qd-parallax-img pointer-events-none absolute -inset-y-[16%] inset-x-0 h-[132%] w-full object-cover object-[50%_88%]"
          />
          {/* Subtle light wash on the left side for razor-sharp dark typography */}
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAF7F2]/90 via-[#FAF7F2]/40 to-transparent sm:w-[50%]"
            aria-hidden="true"
          />
          {/* Delicate decorative circular line arc echoing the reference */}
          <div
            className="qd-window-arc pointer-events-none absolute -top-16 -left-12 h-80 w-80 rounded-full border border-white/60"
            aria-hidden="true"
          />

          <div className="relative z-10 flex min-h-[290px] flex-col justify-between gap-8 px-7 py-10 sm:px-10 lg:min-h-[340px] lg:flex-row lg:items-center lg:px-12">
            {/* Left Copy */}
            <div className="max-w-sm">
              <h2 className="text-[30px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#141517] sm:text-[36px]">
                Your Personal
                <br />
                Learning Workspace
              </h2>
              <p className="mt-2.5 text-[15px] font-medium text-[#2F3238]">
                Focused. Interactive. Yours.
              </p>
              <button
                type="button"
                onClick={() => {
                  trackCta();
                  openLaunch();
                }}
                className="mt-6 inline-flex items-center gap-2.5 rounded-full bg-[#141517] px-6 py-3 text-[14px] font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-[#2A2C31]"
              >
                Start Learning Free
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>

            {/* Right Floating Status Card (scroll parallax outer + gentle float inner) */}
            <div className="qd-window-float ml-auto w-full max-w-[265px] lg:-mt-14">
              <div className="qd-float-gentle flex items-end justify-between gap-3 rounded-[20px] border border-white/75 bg-white/90 p-4 shadow-[0_14px_34px_-16px_rgba(20,21,23,0.28)] backdrop-blur-md">
              <div>
                <div className="flex items-center gap-1.5 text-[14px] font-bold text-[#141517]">
                  <span className="qd-pulse-soft h-2.5 w-2.5 rounded-full bg-[#4ADE80]" aria-hidden="true" />
                  Ready to learn?
                </div>
                <p className="mt-1 text-[11.5px] leading-snug text-[#535760]">
                  Jump into a focused YouTube session with QuietDesk.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openLaunch()}
                aria-label="Open QuietDesk launcher"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141517] text-white transition hover:scale-105 hover:bg-[#2B2D33]"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== FAQ ACCORDION (Native <details>, subtle & clean) ===== */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="mx-auto w-full max-w-[820px] scroll-mt-20 px-5 pb-16 sm:px-8"
      >
        <div className="qd-reveal text-center">
          <h2
            id="faq-heading"
            className="text-[26px] font-extrabold tracking-[-0.025em] text-[#141517] sm:text-[30px]"
          >
            Frequently Asked Questions
          </h2>
        </div>
        <div className="mt-6 space-y-2.5">
          {FAQ_ITEMS.map((item, idx) => (
            <details
              key={item.q}
              className={`qd-faq qd-reveal-card qd-stagger-${Math.min(idx + 1, 5)} group rounded-2xl border border-black/[0.06] bg-white px-5 py-4 shadow-xs transition duration-200 hover:shadow-sm`}
            >
              <summary className="flex items-center justify-between gap-4 text-left text-[14.5px] font-bold text-[#141517]">
                <span>{item.q}</span>
                <ChevronDown
                  className="qd-faq-icon h-4 w-4 shrink-0 text-[#666A73]"
                  aria-hidden="true"
                />
              </summary>
              <p className="mt-3 text-[13.5px] leading-relaxed text-[#52565E]">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <SiteFooter />

      {/* Native Accessible Modals */}
      <LaunchDialog dialogRef={launchRef} initialQuery={launchQuery} />
      <DemoDialog dialogRef={demoRef} onStartLearning={() => openLaunch()} />
    </div>
  );
}
