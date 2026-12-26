export type HeroVariantId = "A" | "B" | "C";

export interface HeroVariantCopy {
  id: HeroVariantId;
  line1: string;
  line2Prefix: string;
  line2Accent: string;
  subtitle: string;
}

export const HERO_VARIANTS: Record<HeroVariantId, HeroVariantCopy> = {
  A: {
    id: "A",
    line1: "Understand",
    line2Prefix: "every ",
    line2Accent: "minute.",
    subtitle:
      "A focused study space where you can watch, ask, note and revise — all in one place.",
  },
  B: {
    id: "B",
    line1: "Master any",
    line2Prefix: "video, ",
    line2Accent: "faster.",
    subtitle:
      "Pause any YouTube lesson to ask AI, snap key frames, and lock concepts in with quick quizzes.",
  },
  C: {
    id: "C",
    line1: "Study calm,",
    line2Prefix: "learn ",
    line2Accent: "deeper.",
    subtitle:
      "Zero Shorts. Zero comment chaos. Just curated lessons, live AI help, and timestamped notes.",
  },
};

const STORAGE_KEY = "quietdesk-hero-ab-v1";
const SESSION_IMP_KEY = "quietdesk-hero-ab-imp-v1";
const SESSION_ENG_KEY = "quietdesk-hero-ab-eng-v1";
const SESSION_CTA_KEY = "quietdesk-hero-ab-cta-v1";

function getAbEndpoint(): string | null {
  const base = (process.env.NEXT_PUBLIC_ASK_API_URL || "").replace(/\/+$/, "");
  if (!base) return null;
  return `${base}/ab/hero`;
}

export function isHeroVariantId(value: string | null | undefined): value is HeroVariantId {
  return value === "A" || value === "B" || value === "C";
}

export function getPreviewHeroVariant(): HeroVariantId | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = new URLSearchParams(window.location.search).get("hero")?.toUpperCase();
    return isHeroVariantId(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function readStoredHeroVariant(): HeroVariantId | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return isHeroVariantId(raw) ? raw : null;
  } catch {
    return null;
  }
}

export function saveStoredHeroVariant(variant: HeroVariantId): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, variant);
  } catch {}
}

export async function fetchAdaptiveHeroVariant(): Promise<HeroVariantId | null> {
  const url = getAbEndpoint();
  if (!url) return null;
  try {
    const res = await fetch(url, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { variant?: string };
    return isHeroVariantId(data.variant) ? data.variant : null;
  } catch {
    return null;
  }
}

export function recordHeroEvent(
  variant: HeroVariantId,
  event: "impression" | "engage" | "cta"
): void {
  if (typeof window === "undefined") return;
  // Never pollute live stats during explicit ?hero=A|B|C previews
  if (getPreviewHeroVariant()) return;

  const url = getAbEndpoint();
  if (!url) return;

  const sessionKey =
    event === "impression"
      ? SESSION_IMP_KEY
      : event === "engage"
        ? SESSION_ENG_KEY
        : SESSION_CTA_KEY;

  try {
    if (sessionStorage.getItem(sessionKey) === "1") return;
    sessionStorage.setItem(sessionKey, "1");
  } catch {
    // Allow continuing if sessionStorage is restricted
  }

  try {
    void fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ variant, event }),
      keepalive: true,
    });
  } catch {}
}
