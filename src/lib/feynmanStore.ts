export interface FeynmanXray {
  score: number;
  nailed: string[];
  misconception: { quote: string; issue: string } | null;
  missingLink: string;
  socraticProbe: string;
  encouragement: string;
}

export interface FeynmanAttempt {
  videoId: string;
  conceptId: string;
  conceptLabel: string;
  explanation: string;
  xray: FeynmanXray;
  savedAt: string;
}

const STORAGE_KEY = "quietdesk-feynman-v1";
const MAX_ENTRIES = 120;

export function readFeynmanAttempts(): FeynmanAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as FeynmanAttempt[]) : [];
  } catch {
    return [];
  }
}

export function saveFeynmanAttempt(attempt: Omit<FeynmanAttempt, "savedAt">): FeynmanAttempt[] {
  const existing = readFeynmanAttempts().filter(
    (a) => !(a.videoId === attempt.videoId && a.conceptId === attempt.conceptId)
  );
  const next: FeynmanAttempt[] = [
    { ...attempt, savedAt: new Date().toISOString() },
    ...existing,
  ].slice(0, MAX_ENTRIES);
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }
  return next;
}

export function getLatestFeynmanMap(videoId: string): Record<string, FeynmanAttempt> {
  const map: Record<string, FeynmanAttempt> = {};
  for (const item of readFeynmanAttempts()) {
    if (item.videoId === videoId && !map[item.conceptId]) {
      map[item.conceptId] = item;
    }
  }
  return map;
}
