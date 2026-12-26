export type SoundCategoryId =
  | "silent"
  | "rain"
  | "thunder"
  | "brown"
  | "ocean"
  | "fireplace"
  | "forest";

export interface FocusSoundTrack {
  id: string;
  title: string;
  source: string;
  genre: string;
  previewUrl: string;
  category: SoundCategoryId | "search";
}

export interface SoundCategoryDef {
  id: Exclude<SoundCategoryId, "silent">;
  label: string;
  query: string;
  requiredTerms: string[];
}

export const SOUND_CATEGORIES: SoundCategoryDef[] = [
  {
    id: "rain",
    label: "Rain",
    query: "gentle rain sound effect nature",
    requiredTerms: ["rain", "drizzle", "shower", "rainfall"],
  },
  {
    id: "thunder",
    label: "Thunder",
    query: "thunderstorm rain sound effects",
    requiredTerms: ["thunder", "storm", "rain"],
  },
  {
    id: "brown",
    label: "Brown Noise",
    query: "brown noise loop pure",
    requiredTerms: ["brown", "noise", "pink", "white"],
  },
  {
    id: "ocean",
    label: "Ocean",
    query: "ocean waves sound effect",
    requiredTerms: ["ocean", "wave", "sea", "surf", "beach"],
  },
  {
    id: "fireplace",
    label: "Fireplace",
    query: "fireplace crackling sound effect",
    requiredTerms: ["fire", "fireplace", "crackle", "crackling", "campfire"],
  },
  {
    id: "forest",
    label: "Forest",
    query: "forest birds sound effect nature",
    requiredTerms: ["forest", "bird", "woods", "nature", "cricket", "stream"],
  },
];

/** Strictly exclude music, songs, melodies, instruments, vocals, and beats */
const BANNED_TEXT_RE =
  /\b(music|song|songs|piano|guitar|jazz|lofi|lo-fi|beats?|chillhop|hip[\s-]?hop|melody|melodic|flute|harp|violin|cello|saxophone|sax|synth|synthesizer|vocal|vocals|singing|singer|choir|chant|mantra|binaural|isochronic|solfeggio|hz|orchestra|acoustic|karaoke|remix|cover|acoustic|edm|pop|rock|rap|track|symphony|ballad|instrumental|spa\s+music|yoga\s+music|study\s+music|sleep\s+music|meditation\s+music|lullaby|ft\.|feat\.|concert|soundtrack|score|theme)\b/i;

const BANNED_GENRES = new Set([
  "pop",
  "rock",
  "hip-hop/rap",
  "jazz",
  "classical",
  "r&b/soul",
  "country",
  "metal",
  "indie",
  "alternative",
  "latin",
  "reggae",
  "blues",
  "k-pop",
  "j-pop",
  "dance",
  "disco",
  "folk",
  "singer/songwriter",
  "christian & gospel",
  "soundtrack",
  "holiday",
]);

const PREFERRED_GENRES = new Set(["sound effects", "nature", "ambient", "environmental"]);

const SOUND_KEYWORDS_RE =
  /\b(rain|thunder|storm|wave|waves|ocean|sea|surf|fire|fireplace|crackle|crackling|campfire|noise|brown|white|pink|wind|forest|birds?|crickets?|stream|river|waterfall|brook|fan|blizzard|drizzle|night\s+sounds|nature\s+sounds|sound\s+effect|ambience|ambient\s+sound)\b/i;

interface ItunesResult {
  trackId?: number;
  trackName?: string;
  artistName?: string;
  primaryGenreName?: string;
  previewUrl?: string;
  kind?: string;
  wrapperType?: string;
}

const memoryCache = new Map<string, FocusSoundTrack[]>();

function isPureFocusSound(
  item: ItunesResult,
  requiredTerms?: string[]
): boolean {
  if (!item.previewUrl || !item.trackName) return false;
  if (item.wrapperType && item.wrapperType !== "track") return false;
  if (item.kind && item.kind !== "song") return false;

  const title = item.trackName.trim();
  const artist = (item.artistName || "").trim();
  const genre = (item.primaryGenreName || "").trim().toLowerCase();
  const combined = `${title} ${artist}`;

  if (BANNED_GENRES.has(genre)) return false;
  if (BANNED_TEXT_RE.test(combined)) return false;

  // Must actually sound like an ambient / nature / noise effect
  const matchesSound = SOUND_KEYWORDS_RE.test(combined) || PREFERRED_GENRES.has(genre);
  if (!matchesSound) return false;

  if (requiredTerms && requiredTerms.length > 0) {
    const lower = combined.toLowerCase();
    if (!requiredTerms.some((t) => lower.includes(t))) return false;
  }

  return true;
}

function scoreTrack(item: ItunesResult): number {
  const genre = (item.primaryGenreName || "").toLowerCase();
  const title = (item.trackName || "").toLowerCase();
  let score = 0;
  if (genre === "sound effects") score += 6;
  if (genre === "nature") score += 5;
  if (genre === "ambient") score += 3;
  if (/\bloop\b|\bseamless\b|\bpure\b/.test(title)) score += 3;
  if (/\bwhite noise\b|\bbrown noise\b|\bpink noise\b/.test(title)) score += 2;
  if (/\bsleep\b|\brelax\b/.test(title)) score += 0.5;
  // Penalize very long cluttered promo titles
  if (title.length > 52) score -= 2;
  return score;
}

function cleanDisplayTitle(raw: string): string {
  return raw
    .replace(/\([^)]*(?:hours?|loop|version|hq|hd|sleep|relax|aid|remaster)[^)]*\)/gi, "")
    .replace(/\s*[-–|:]\s*(?:for deep sleep|for sleeping|for studying|aid for sleeping|fall asleep|sleep sounds|relaxation).*$/i, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, 42);
}

async function queryItunes(
  term: string,
  category: SoundCategoryId | "search",
  requiredTerms?: string[],
  limit = 6
): Promise<FocusSoundTrack[]> {
  const cacheKey = `${category}:${term.toLowerCase().trim()}`;
  const cached = memoryCache.get(cacheKey);
  if (cached) return cached;

  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    term
  )}&media=music&entity=song&limit=35`;

  const res = await fetch(url, { signal: AbortSignal.timeout(7500) });
  if (!res.ok) throw new Error("iTunes Search API request failed");
  const json = (await res.json()) as { results?: ItunesResult[] };
  const rawResults = Array.isArray(json.results) ? json.results : [];

  const seenTitles = new Set<string>();
  const tracks = rawResults
    .filter((item) => isPureFocusSound(item, requiredTerms))
    .sort((a, b) => scoreTrack(b) - scoreTrack(a))
    .reduce<FocusSoundTrack[]>((acc, item) => {
      if (acc.length >= limit) return acc;
      const clean = cleanDisplayTitle(item.trackName || "");
      const dedupeKey = clean.toLowerCase();
      if (!clean || seenTitles.has(dedupeKey)) return acc;
      seenTitles.add(dedupeKey);
      acc.push({
        id: String(item.trackId ?? item.previewUrl),
        title: clean,
        source: (item.artistName || "iTunes Ambient").split(/,|&/)[0].trim().slice(0, 28),
        genre: item.primaryGenreName || "Sound",
        previewUrl: item.previewUrl!,
        category,
      });
      return acc;
    }, []);

  memoryCache.set(cacheKey, tracks);
  return tracks;
}

export function fetchCategorySounds(
  category: Exclude<SoundCategoryId, "silent">
): Promise<FocusSoundTrack[]> {
  const def = SOUND_CATEGORIES.find((c) => c.id === category);
  if (!def) return Promise.resolve([]);
  return queryItunes(def.query, category, def.requiredTerms, 6);
}

export function searchPureSounds(rawQuery: string): Promise<FocusSoundTrack[]> {
  const trimmed = rawQuery.trim().slice(0, 40);
  if (!trimmed) return Promise.resolve([]);
  // Always steer query toward non-music sound effects
  const steered = /\bsound|noise|ambien/i.test(trimmed)
    ? trimmed
    : `${trimmed} sound effect`;
  return queryItunes(steered, "search", undefined, 6);
}

/** Dual-deck crossfade looper so 30s iTunes sound previews flow seamlessly without gaps */
export class ItunesAmbientPlayer {
  private deckA: HTMLAudioElement | null = null;
  private deckB: HTMLAudioElement | null = null;
  private activeDeck: "A" | "B" = "A";
  private currentUrl = "";
  private volume = 0.4;
  private rafId: number | null = null;
  private monitorId: number | null = null;
  private crossfading = false;
  private playing = false;
  private onFailCallback: (() => void) | null = null;

  private ensureDecks(): [HTMLAudioElement, HTMLAudioElement] {
    if (!this.deckA) {
      this.deckA = new Audio();
      this.deckA.preload = "auto";
      this.deckA.crossOrigin = "anonymous";
    }
    if (!this.deckB) {
      this.deckB = new Audio();
      this.deckB.preload = "auto";
      this.deckB.crossOrigin = "anonymous";
    }
    return [this.deckA, this.deckB];
  }

  private getCurrent(): HTMLAudioElement | null {
    return this.activeDeck === "A" ? this.deckA : this.deckB;
  }

  private getNext(): HTMLAudioElement | null {
    return this.activeDeck === "A" ? this.deckB : this.deckA;
  }

  async play(url: string, volume: number, onFail?: () => void): Promise<boolean> {
    if (typeof window === "undefined") return false;
    this.volume = Math.max(0, Math.min(1, volume));
    this.onFailCallback = onFail ?? null;

    if (this.currentUrl === url && this.playing) {
      this.setVolume(this.volume);
      return true;
    }

    this.stop();
    this.currentUrl = url;
    const [a, b] = this.ensureDecks();
    a.src = url;
    b.src = url;
    a.volume = 0;
    b.volume = 0;
    a.currentTime = 0;
    b.currentTime = 0;
    this.activeDeck = "A";
    this.crossfading = false;

    try {
      await a.play();
      this.playing = true;
      this.fadeDeck(a, 0, this.volume, 600);
      this.startLoopMonitor();
      return true;
    } catch {
      this.playing = false;
      this.onFailCallback?.();
      return false;
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (!this.crossfading) {
      const cur = this.getCurrent();
      if (cur && this.playing) cur.volume = this.volume;
    }
  }

  stop(): void {
    this.playing = false;
    this.crossfading = false;
    this.currentUrl = "";
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.monitorId !== null) {
      window.clearInterval(this.monitorId);
      this.monitorId = null;
    }
    [this.deckA, this.deckB].forEach((d) => {
      if (!d) return;
      try {
        d.pause();
        d.currentTime = 0;
        d.volume = 0;
      } catch {}
    });
  }

  private fadeDeck(
    deck: HTMLAudioElement,
    from: number,
    to: number,
    durationMs: number,
    onDone?: () => void
  ): void {
    const start = performance.now();
    const step = (now: number) => {
      if (!this.playing) return;
      const t = Math.min(1, (now - start) / durationMs);
      const eased = t * (2 - t);
      try {
        deck.volume = Math.max(0, Math.min(1, from + (to - from) * eased));
      } catch {}
      if (t < 1) {
        this.rafId = requestAnimationFrame(step);
      } else {
        onDone?.();
      }
    };
    requestAnimationFrame(step);
  }

  private startLoopMonitor(): void {
    if (this.monitorId !== null) window.clearInterval(this.monitorId);
    this.monitorId = window.setInterval(() => {
      if (!this.playing || this.crossfading) return;
      const cur = this.getCurrent();
      const next = this.getNext();
      if (!cur || !next || !cur.duration || Number.isNaN(cur.duration)) return;

      const remaining = cur.duration - cur.currentTime;
      const fadeSec = Math.min(2.6, cur.duration * 0.12);
      if (remaining <= fadeSec) {
        this.crossfading = true;
        next.currentTime = 0;
        next.volume = 0;
        next
          .play()
          .then(() => {
            const target = this.volume;
            const outDeck = cur;
            const inDeck = next;
            this.fadeDeck(outDeck, outDeck.volume, 0, fadeSec * 1000, () => {
              try {
                outDeck.pause();
                outDeck.currentTime = 0;
              } catch {}
            });
            this.fadeDeck(inDeck, 0, target, fadeSec * 1000, () => {
              this.activeDeck = this.activeDeck === "A" ? "B" : "A";
              this.crossfading = false;
            });
          })
          .catch(() => {
            this.crossfading = false;
          });
      }
    }, 250);
  }
}
