# QuietDesk

QuietDesk is a distraction-free YouTube learning workspace designed to help students watch, understand, note, test, and revise complex topics in one calm tab.

**Live App:** https://quietdesk-2026.web.app

## Features

- **Distraction-Free Study Room (`/study`):** Clean `youtube-nocookie.com` player with custom controls, click/drag progress scrubber, buffered bar, keyboard shortcuts, and Study Room dark mode.
- **Study Intent Guard & Focus Shield:** Verifies loaded YouTube videos server-side (YouTube oEmbed + AI classifier) against the learner's active study intent and blocks entertainment/off-topic distractions before playback starts.
- **Ask Doo Tutor:** Multi-mode AI tutor (`Socratic Guide`, `Explain Simply`, `Step-by-Step`, `Quiz Me`, `Fix Mistake`) grounded in the lesson concept graph, prerequisites, saved notes, snapshot captions, quiz weak spots, and optional pasted transcript — with a **5 free asks / 12-hour reset** quota and animated Doo reactions.
- **Intelligent Notes Library:** Auto-detects concept links on saved notes, generates 1-click **Note-to-Quiz** checks (instant local + optional AI deepen), turns notes into spaced-repetition **Revision Cards**, and exports `.md` study packs.
- **Concept Graph & Teach Doo (Feynman Mirror):** Interactive prerequisite concept map with root-cause tracing and typed/voice teach-back X-Ray diagnostics.
- **Curated Feed & Structured Courses (`/feed`):** 71 verified educational lessons including 4 Harvard CS50 courses (`CS50x 2025`, `CS50P Python`, `CS50AI`, `CS50 Cybersecurity`) with a collapsible left-side curriculum sidebar.
- **Learning Roadmap (`/roadmap`):** Guided goal planner building a step-by-step path with daily quests.
- **Cozy Pomodoro Focus Room (`/focus`):** Animated Doo dotLottie companion, Pomodoro cycle tracking, daily stats/history, contextual Ask Doo drawer, and pure non-music ambient focus sounds via the iTunes Search API with seamless crossfade looping.
- **Onboarding, Auth & Contact (`/onboarding`, `/login`, `/contact`):** Firebase Auth (Google + Email/Password), Turnstile-protected contact form, and hero A/B testing via Cloudflare Durable Objects.

## Tech Stack

- **Frontend:** Next.js 15 (App Router, static export), React 19, TypeScript, Tailwind CSS v4, `@lottiefiles/dotlottie-react`, `lucide-react`
- **Auth & Data:** Firebase Authentication, Cloud Firestore, local browser storage (`localStorage` / IndexedDB for local frame snapshots)
- **Backend / Security:** Cloudflare Workers (`cf` CLI), SQLite-backed Durable Objects (12-hour rolling AI quota, rate limiting, hero A/B stats, backup inbox), Cloudflare Turnstile, Groq API

## Project Structure

```text
src/
  app/            # App Router pages (/, /onboarding, /login, /feed, /study, /roadmap, /focus, /contact, /privacy, /terms)
  components/     # UI components (AskAiPanel, NotesLibraryPanel, YouTubeStudyPlayer, FocusShieldCard, etc.)
  data/           # Concept graphs and lesson checkpoints
  lib/            # Catalog, intent guard, notes intelligence, roadmap engine, tracker, ambient sound player
public/
  animations/     # Doo dotLottie vector animations
  images/         # UI artwork and mascot assets
worker/
  src/index.ts    # Cloudflare Worker API & QuotaStore Durable Object
  cloudflare.config.ts
```

## Local Setup

1. **Install frontend dependencies**
   ```bash
   npm install
   ```
2. **Configure environment variables**
   Copy `.env.local.example` to `.env.local` and supply your own Firebase Web App config, Cloudflare Worker URL, and Turnstile site key.
3. **Run the frontend**
   ```bash
   npm run dev
   ```
4. **Configure and run the Cloudflare Worker (optional)**
   ```bash
   cd worker
   npm install
   npm run dev
   ```
   Configure `GROQ_API_KEY`, `TURNSTILE_SECRET`, and (for Firestore contact forwarding) `FIREBASE_SERVICE_ACCOUNT_JSON` as encrypted Cloudflare Worker secrets — never commit secrets to source control.

## Third-Party Content Notice

QuietDesk embeds third-party educational YouTube videos via YouTube's official privacy-enhanced IFrame API without downloading or redistributing creator media. All video copyrights remain with their respective creators.
