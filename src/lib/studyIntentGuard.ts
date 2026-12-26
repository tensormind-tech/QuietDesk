import { COURSE_CATALOG, getCourseByVideoId, type CatalogCourse } from "./catalog";

export type IntentAlignment =
  | "aligned"
  | "adjacent_study"
  | "off_topic"
  | "entertainment";

export interface VideoIntentVerdict {
  isEducational: boolean;
  alignment: IntentAlignment;
  confidence: number;
  detectedSubject: string;
  reason: string;
  suggestedAction: "allow" | "warn_switch" | "block";
  dooMessage: string;
  videoTitle: string;
  videoChannel: string;
  source: "catalog" | "ai" | "local";
}

const CACHE_KEY = "quietdesk-intent-cache-v1";

const ENTERTAINMENT_PATTERNS = [
  /mrbeast/i,
  /gaming/i,
  /\bgta\b/i,
  /minecraft/i,
  /fortnite/i,
  /valorant/i,
  /roblox/i,
  /prank/i,
  /reaction/i,
  /\bvlog\b/i,
  /try not to laugh/i,
  /funny moments/i,
  /every second you survive/i,
  /last to leave/i,
  /6 stars/i,
  /official music video/i,
  /lyrics video/i,
  /music video/i,
  /trailer/i,
  /highlights/i,
  /unboxing/i,
  /challenge/i,
  /\$\d[\d,]*\s+(every|challenge|vs|survive)/i,
  /roast/i,
  /podcast clips/i,
  /streamer/i,
  /playthrough/i,
  /gameplay/i,
];

const EDUCATIONAL_PATTERNS = [
  /\blecture\b/i,
  /\btutorial\b/i,
  /\bcourse\b/i,
  /\bexplained\b/i,
  /\bcrash course\b/i,
  /\bcs50\b/i,
  /\bmit\b/i,
  /\bkhan academy\b/i,
  /\b3blue1brown\b/i,
  /\bfreecodecamp\b/i,
  /\bcalculus\b/i,
  /\balgebra\b/i,
  /\blinear algebra\b/i,
  /\bpython\b/i,
  /\balgorithm/i,
  /\bdata structure/i,
  /\bphysics\b/i,
  /\bchemistry\b/i,
  /\bbiology\b/i,
  /\bhistory\b/i,
  /\beconomics\b/i,
  /\btheorem\b/i,
  /\bproof\b/i,
  /\bprogramming\b/i,
  /\bcoding\b/i,
  /\bjavascript\b/i,
  /\breact\b/i,
  /\bsql\b/i,
  /\bneural network/i,
  /\bmachine learning/i,
  /\bcybersecurity/i,
  /\bderivative/i,
  /\bintegral/i,
  /\bmathematics\b|\bmath\b/i,
  /\bengineering\b/i,
  /\bleetcode\b/i,
  /\bintro(?:duction)? to\b/i,
  /\blearn\s+[a-z+#]+/i,
];

function readCache(): Record<string, VideoIntentVerdict> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, VideoIntentVerdict>) : {};
  } catch {
    return {};
  }
}

function writeCache(cache: Record<string, VideoIntentVerdict>): void {
  if (typeof window === "undefined") return;
  try {
    // Keep cache compact (last 60 verdicts)
    const keys = Object.keys(cache);
    const trimmed: Record<string, VideoIntentVerdict> = {};
    for (const k of keys.slice(-60)) {
      trimmed[k] = cache[k];
    }
    localStorage.setItem(CACHE_KEY, JSON.stringify(trimmed));
  } catch {}
}

export function classifyVideoLocally(
  videoTitle: string,
  videoChannel: string,
  intendedTopic: string
): VideoIntentVerdict {
  const combined = `${videoTitle} ${videoChannel}`;
  const intentLower = intendedTopic.toLowerCase();

  const hitEnt = ENTERTAINMENT_PATTERNS.some((rx) => rx.test(combined));
  const hitEdu = EDUCATIONAL_PATTERNS.some((rx) => rx.test(combined));

  if (hitEnt && !/\b(lecture|course|tutorial|programming|cs50|explained)\b/i.test(videoTitle)) {
    return {
      isEducational: false,
      alignment: "entertainment",
      confidence: 88,
      detectedSubject: /gaming|gta|minecraft|fortnite|roblox|valorant|6 stars|gameplay/i.test(combined)
        ? "Gaming Entertainment"
        : /music|lyrics/i.test(combined)
          ? "Music & Entertainment"
          : "Entertainment",
      reason: `You're studying ${intendedTopic}, but "${videoTitle}" by ${videoChannel} looks like entertainment rather than a study lesson.`,
      suggestedAction: "block",
      dooMessage: "QuietDesk paused this before it broke your focus. Pick an on-topic lesson below!",
      videoTitle,
      videoChannel,
      source: "local",
    };
  }

  if (hitEdu) {
    // Rough overlap check between intended topic words and video title/channel
    const intentTokens = intentLower
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !["track", "and", "the", "for", "with"].includes(t));
    const matchesIntent =
      intentTokens.length === 0 ||
      intentTokens.some((tok) => combined.toLowerCase().includes(tok));

    if (matchesIntent) {
      return {
        isEducational: true,
        alignment: "aligned",
        confidence: 78,
        detectedSubject: intendedTopic,
        reason: `This looks like an educational lesson aligned with ${intendedTopic}.`,
        suggestedAction: "allow",
        dooMessage: "Locked in — matches your study intent!",
        videoTitle,
        videoChannel,
        source: "local",
      };
    }

    return {
      isEducational: true,
      alignment: "adjacent_study",
      confidence: 72,
      detectedSubject: "Educational Video",
      reason: `This appears educational, though it may be outside your active "${intendedTopic}" focus.`,
      suggestedAction: "warn_switch",
      dooMessage: "Want to switch your session focus to match this lesson?",
      videoTitle,
      videoChannel,
      source: "local",
    };
  }

  // Fail safe for unknown ambiguous videos: ask user before playing distractions
  return {
    isEducational: false,
    alignment: "off_topic",
    confidence: 55,
    detectedSubject: "Unverified / Off-Topic",
    reason: `QuietDesk couldn't confirm "${videoTitle}" matches your study goal (${intendedTopic}).`,
    suggestedAction: "block",
    dooMessage: "Keep your study desk clean — pick a curated lesson or paste a lecture/tutorial URL.",
    videoTitle,
    videoChannel,
    source: "local",
  };
}

export async function checkVideoStudyIntent(args: {
  videoId: string;
  videoTitle: string;
  videoChannel: string;
  intendedTopic: string;
}): Promise<VideoIntentVerdict> {
  const { videoId, videoTitle, videoChannel, intendedTopic } = args;

  // 1. Instant allow for curated verified catalog lessons (0ms)
  const known = getCourseByVideoId(videoId);
  if (known) {
    return {
      isEducational: true,
      alignment: "aligned",
      confidence: 100,
      detectedSubject: known.topic.toUpperCase(),
      reason: "Verified lesson from the QuietDesk curated library.",
      suggestedAction: "allow",
      dooMessage: "Curated and distraction-free — you're good to go!",
      videoTitle: known.title,
      videoChannel: known.channel,
      source: "catalog",
    };
  }

  const cacheKey = `${videoId}::${intendedTopic.trim().toLowerCase()}`;
  const cache = readCache();
  if (cache[cacheKey]) {
    return cache[cacheKey];
  }

  // 2. Ask Cloudflare Worker AI classifier (authoritative server-side YouTube oEmbed + Groq)
  const baseUrl = (process.env.NEXT_PUBLIC_ASK_API_URL || "").replace(/\/+$/, "");
  if (baseUrl) {
    try {
      const res = await fetch(`${baseUrl}/check-video`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(7000),
        body: JSON.stringify({ videoId, intendedTopic }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          ok?: boolean;
          verdict?: Omit<VideoIntentVerdict, "source">;
        };
        if (data.ok && data.verdict) {
          const full: VideoIntentVerdict = { ...data.verdict, source: "ai" };
          cache[cacheKey] = full;
          writeCache(cache);
          return full;
        }
      }
    } catch {
      // Fall through cleanly to local heuristic classifier
    }
  }

  // 3. Local heuristic fallback
  const localVerdict = classifyVideoLocally(videoTitle, videoChannel, intendedTopic);
  return localVerdict;
}

export function getOnTopicRecommendations(
  trackOrTopic: string,
  limit = 3
): CatalogCourse[] {
  const key = trackOrTopic.toLowerCase();
  const matched = COURSE_CATALOG.filter(
    (c) =>
      c.track.toLowerCase() === key ||
      c.topic.toLowerCase() === key ||
      key.includes(c.topic.toLowerCase()) ||
      key.includes(c.track.toLowerCase())
  );
  const pool = matched.length >= limit ? matched : [...matched, ...COURSE_CATALOG];
  const seen = new Set<string>();
  const out: CatalogCourse[] = [];
  for (const c of pool) {
    if (seen.has(c.videoId)) continue;
    seen.add(c.videoId);
    out.push(c);
    if (out.length >= limit) break;
  }
  return out;
}
