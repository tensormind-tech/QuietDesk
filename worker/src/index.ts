import { DurableObject } from "cloudflare:workers";

interface WorkerEnv {
  GROQ_API_KEY: string;
  TURNSTILE_SECRET: string;
  TURNSTILE_ACTION: string;
  TURNSTILE_HOSTNAMES: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_SERVICE_ACCOUNT_JSON?: string;
  MAX_ASKS: string;
  GROQ_MODEL: string;
  QUOTA: DurableObjectNamespace<QuotaStore>;
}

const ALLOWED_ORIGINS = new Set([
  "https://quietdesk-2026.web.app",
  "https://quietdesk-2026.firebaseapp.com",
  "http://localhost:3000",
  "http://localhost:3100",
  "http://localhost:5000",
]);

const FIREBASE_JWKS_URL =
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

const TURNSTILE_SITEVERIFY_URL =
  "https://challenges.cloudflare.com/turnstile/v0/siteverify";

interface JwkKey extends JsonWebKey {
  kid?: string;
}

const QUOTA_RESET_WINDOW_MS = 12 * 60 * 60 * 1000; // 12 hours
const QUOTA_RESET_HOURS = 12;

function formatResetEta(resetAt: number | null): string {
  if (!resetAt) return "12h";
  const ms = Math.max(0, resetAt - Date.now());
  const totalMins = Math.ceil(ms / 60_000);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
  if (hrs > 0) return `${hrs}h`;
  if (mins > 1) return `${mins}m`;
  return "under 1m";
}

/** SQLite-backed Durable Object for race-condition-proof per-user quota tracking (resets every 12h) */
export class QuotaStore extends DurableObject<WorkerEnv> {
  private ensureQuotaTables(): void {
    this.ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS quota (id INTEGER PRIMARY KEY CHECK (id = 1), used INTEGER NOT NULL DEFAULT 0)"
    );
    this.ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS quota_window (id INTEGER PRIMARY KEY CHECK (id = 1), used INTEGER NOT NULL DEFAULT 0, reset_at INTEGER)"
    );
  }

  private getState(): { used: number; resetAt: number | null } {
    this.ensureQuotaTables();
    const now = Date.now();
    const rows = this.ctx.storage.sql
      .exec("SELECT used, reset_at FROM quota_window WHERE id = 1")
      .toArray();

    if (rows.length === 0) {
      // Smoothly migrate any legacy quota count into a fresh 12-hour window
      const legacy = this.ctx.storage.sql
        .exec("SELECT used FROM quota WHERE id = 1")
        .toArray();
      const legacyUsed = legacy.length > 0 ? Number(legacy[0].used) || 0 : 0;
      if (legacyUsed > 0) {
        const resetAt = now + QUOTA_RESET_WINDOW_MS;
        this.ctx.storage.sql.exec(
          "INSERT INTO quota_window (id, used, reset_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET used = excluded.used, reset_at = excluded.reset_at",
          legacyUsed,
          resetAt
        );
        return { used: legacyUsed, resetAt };
      }
      return { used: 0, resetAt: null };
    }

    const used = Number(rows[0].used) || 0;
    const rawReset = rows[0].reset_at;
    const resetAt =
      rawReset !== null && rawReset !== undefined && Number(rawReset) > 0
        ? Number(rawReset)
        : null;

    // Auto-reset once the 12-hour window has expired
    if (resetAt !== null && now >= resetAt) {
      this.ctx.storage.sql.exec(
        "INSERT INTO quota_window (id, used, reset_at) VALUES (1, 0, NULL) ON CONFLICT(id) DO UPDATE SET used = 0, reset_at = NULL"
      );
      this.ctx.storage.sql.exec(
        "INSERT INTO quota (id, used) VALUES (1, 0) ON CONFLICT(id) DO UPDATE SET used = 0"
      );
      return { used: 0, resetAt: null };
    }

    return { used, resetAt };
  }

  private setState(used: number, resetAt: number | null): void {
    this.ensureQuotaTables();
    this.ctx.storage.sql.exec(
      "INSERT INTO quota_window (id, used, reset_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET used = excluded.used, reset_at = excluded.reset_at",
      used,
      resetAt
    );
    this.ctx.storage.sql.exec(
      "INSERT INTO quota (id, used) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET used = excluded.used",
      used
    );
  }

  async status(): Promise<{ used: number; resetAt: number | null }> {
    return this.getState();
  }

  async reserve(
    limit: number
  ): Promise<{ allowed: boolean; used: number; resetAt: number | null }> {
    const cur = this.getState();
    if (cur.used >= limit) {
      return { allowed: false, used: cur.used, resetAt: cur.resetAt };
    }
    const nextUsed = cur.used + 1;
    const nextResetAt =
      cur.resetAt && cur.resetAt > Date.now()
        ? cur.resetAt
        : Date.now() + QUOTA_RESET_WINDOW_MS;
    this.setState(nextUsed, nextResetAt);
    return { allowed: true, used: nextUsed, resetAt: nextResetAt };
  }

  async refund(): Promise<{ used: number; resetAt: number | null }> {
    const cur = this.getState();
    const nextUsed = Math.max(0, cur.used - 1);
    const nextResetAt = nextUsed === 0 ? null : cur.resetAt;
    this.setState(nextUsed, nextResetAt);
    return { used: nextUsed, resetAt: nextResetAt };
  }

  async hitRateLimit(maxHits: number, windowMs: number): Promise<boolean> {
    this.ctx.storage.sql.exec(
      "CREATE TABLE IF NOT EXISTS rate_hits (ts INTEGER NOT NULL)"
    );
    const now = Date.now();
    const cutoff = now - windowMs;
    this.ctx.storage.sql.exec("DELETE FROM rate_hits WHERE ts < ?", cutoff);
    const rows = this.ctx.storage.sql
      .exec("SELECT COUNT(*) AS cnt FROM rate_hits")
      .toArray();
    const count = rows.length > 0 ? Number(rows[0].cnt) || 0 : 0;
    if (count >= maxHits) {
      return false;
    }
    this.ctx.storage.sql.exec("INSERT INTO rate_hits (ts) VALUES (?)", now);
    return true;
  }

  async saveContactMessage(record: {
    id: string;
    createdAt: string;
    name: string;
    email: string;
    topic: string;
    relatedUrl: string | null;
    message: string;
    uid: string | null;
    firestoreSaved: boolean;
  }): Promise<void> {
    this.ctx.storage.sql.exec(
      `CREATE TABLE IF NOT EXISTS contact_messages (
        id TEXT PRIMARY KEY,
        created_at TEXT NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        topic TEXT NOT NULL,
        related_url TEXT,
        message TEXT NOT NULL,
        uid TEXT,
        firestore_saved INTEGER NOT NULL DEFAULT 0
      )`
    );
    this.ctx.storage.sql.exec(
      `INSERT OR REPLACE INTO contact_messages
       (id, created_at, name, email, topic, related_url, message, uid, firestore_saved)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      record.id,
      record.createdAt,
      record.name,
      record.email,
      record.topic,
      record.relatedUrl,
      record.message,
      record.uid,
      record.firestoreSaved ? 1 : 0
    );
  }

  private ensureHeroAbTable(): void {
    this.ctx.storage.sql.exec(
      `CREATE TABLE IF NOT EXISTS hero_ab (
        variant TEXT PRIMARY KEY,
        impressions INTEGER NOT NULL DEFAULT 0,
        engagements INTEGER NOT NULL DEFAULT 0,
        cta_clicks INTEGER NOT NULL DEFAULT 0
      )`
    );
    for (const v of ["A", "B", "C"]) {
      this.ctx.storage.sql.exec(
        "INSERT OR IGNORE INTO hero_ab (variant, impressions, engagements, cta_clicks) VALUES (?, 0, 0, 0)",
        v
      );
    }
  }

  private readHeroAbSnapshot(): {
    stats: Record<"A" | "B" | "C", { impressions: number; engagements: number; ctaClicks: number; score: number }>;
    leader: "A" | "B" | "C";
    mode: "warmup" | "optimizing";
    totalImpressions: number;
  } {
    this.ensureHeroAbTable();
    const rows = this.ctx.storage.sql
      .exec("SELECT variant, impressions, engagements, cta_clicks FROM hero_ab")
      .toArray();
    const stats: Record<
      "A" | "B" | "C",
      { impressions: number; engagements: number; ctaClicks: number; score: number }
    > = {
      A: { impressions: 0, engagements: 0, ctaClicks: 0, score: 0 },
      B: { impressions: 0, engagements: 0, ctaClicks: 0, score: 0 },
      C: { impressions: 0, engagements: 0, ctaClicks: 0, score: 0 },
    };
    for (const row of rows) {
      const v = String(row.variant) as "A" | "B" | "C";
      if (v === "A" || v === "B" || v === "C") {
        const impressions = Number(row.impressions) || 0;
        const engagements = Number(row.engagements) || 0;
        const ctaClicks = Number(row.cta_clicks) || 0;
        // Engagement score weights primary CTA clicks 2x over general engagements
        const score =
          impressions > 0
            ? Number((((ctaClicks * 2 + engagements) / impressions) * 100).toFixed(2))
            : 0;
        stats[v] = { impressions, engagements, ctaClicks, score };
      }
    }
    const keys: ("A" | "B" | "C")[] = ["A", "B", "C"];
    const totalImpressions =
      stats.A.impressions + stats.B.impressions + stats.C.impressions;
    const minImpressions = Math.min(
      stats.A.impressions,
      stats.B.impressions,
      stats.C.impressions
    );
    const mode: "warmup" | "optimizing" =
      minImpressions >= 10 && totalImpressions >= 30 ? "optimizing" : "warmup";

    // Highest engagement score leads; ties break by CTA clicks, then alphabetical control A
    const leader = keys.reduce((best, cur) => {
      if (stats[cur].score > stats[best].score) return cur;
      if (stats[cur].score === stats[best].score) {
        if (stats[cur].ctaClicks > stats[best].ctaClicks) return cur;
      }
      return best;
    }, "A" as "A" | "B" | "C");

    return { stats, leader, mode, totalImpressions };
  }

  async heroAbPick(): Promise<{
    variant: "A" | "B" | "C";
    leader: "A" | "B" | "C";
    mode: "warmup" | "optimizing";
    totalImpressions: number;
    stats: Record<"A" | "B" | "C", { impressions: number; engagements: number; ctaClicks: number; score: number }>;
  }> {
    const snap = this.readHeroAbSnapshot();
    const keys: ("A" | "B" | "C")[] = ["A", "B", "C"];
    let variant: "A" | "B" | "C";
    if (snap.mode === "warmup") {
      // Balance impressions evenly during warm-up phase
      const minImp = Math.min(...keys.map((k) => snap.stats[k].impressions));
      const tied = keys.filter((k) => snap.stats[k].impressions === minImp);
      variant = tied[Math.floor(Math.random() * tied.length)];
    } else {
      // Epsilon-greedy: show highest-engagement variant to 80% of new visitors, explore 20%
      if (Math.random() < 0.8) {
        variant = snap.leader;
      } else {
        const challengers = keys.filter((k) => k !== snap.leader);
        variant = challengers[Math.floor(Math.random() * challengers.length)];
      }
    }
    return { variant, ...snap };
  }

  async heroAbRecord(
    variant: "A" | "B" | "C",
    event: "impression" | "engage" | "cta"
  ): Promise<{
    leader: "A" | "B" | "C";
    mode: "warmup" | "optimizing";
    totalImpressions: number;
    stats: Record<"A" | "B" | "C", { impressions: number; engagements: number; ctaClicks: number; score: number }>;
  }> {
    this.ensureHeroAbTable();
    if (event === "impression") {
      this.ctx.storage.sql.exec(
        "UPDATE hero_ab SET impressions = impressions + 1 WHERE variant = ?",
        variant
      );
    } else if (event === "engage") {
      this.ctx.storage.sql.exec(
        "UPDATE hero_ab SET engagements = engagements + 1 WHERE variant = ?",
        variant
      );
    } else if (event === "cta") {
      this.ctx.storage.sql.exec(
        "UPDATE hero_ab SET cta_clicks = cta_clicks + 1 WHERE variant = ?",
        variant
      );
    }
    return this.readHeroAbSnapshot();
  }
}

function corsHeaders(origin: string | null): HeadersInit {
  const headers: Record<string, string> = {
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Vary"] = "Origin";
  }
  return headers;
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  origin: string | null
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      ...corsHeaders(origin),
    },
  });
}

function base64UrlToBytes(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4;
  const padded = pad ? normalized + "=".repeat(4 - pad) : normalized;
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(input: string): T {
  const bytes = base64UrlToBytes(input);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}

async function verifyFirebaseIdToken(
  token: string,
  projectId: string
): Promise<{ uid: string }> {
  const parts = token.split(".");
  if (parts.length !== 3) {
    throw new Error("Malformed token");
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const header = decodeBase64UrlJson<{ alg?: string; kid?: string }>(headerB64);
  if (header.alg !== "RS256" || !header.kid) {
    throw new Error("Unsupported token algorithm");
  }

  const jwksRes = await fetch(FIREBASE_JWKS_URL, {
    cf: { cacheTtl: 3600, cacheEverything: true },
  });
  if (!jwksRes.ok) {
    throw new Error("Could not fetch verification keys");
  }
  const jwks = (await jwksRes.json()) as { keys?: JwkKey[] };
  const matchingKey = jwks.keys?.find((k) => k.kid === header.kid);
  if (!matchingKey) {
    throw new Error("Unknown signing key");
  }

  const cryptoKey = await crypto.subtle.importKey(
    "jwk",
    matchingKey,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signedBytes = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const signatureBytes = base64UrlToBytes(sigB64);
  const valid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    cryptoKey,
    signatureBytes,
    signedBytes
  );
  if (!valid) {
    throw new Error("Invalid token signature");
  }

  const payload = decodeBase64UrlJson<{
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
  }>(payloadB64);

  const now = Math.floor(Date.now() / 1000);
  if (payload.aud !== projectId) throw new Error("Token audience mismatch");
  if (payload.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error("Token issuer mismatch");
  }
  if (!payload.sub || typeof payload.sub !== "string") throw new Error("Missing subject");
  if (typeof payload.exp !== "number" || payload.exp <= now) throw new Error("Token expired");
  if (typeof payload.iat !== "number" || payload.iat > now + 300) {
    throw new Error("Token issued in the future");
  }

  return { uid: payload.sub };
}

async function verifyTurnstileToken(
  token: unknown,
  env: WorkerEnv,
  clientIp: string | null,
  actionOverride?: string
): Promise<boolean> {
  const expectedAction = actionOverride || env.TURNSTILE_ACTION || "ask_ai";
  const expectedHostnames = new Set(
    (env.TURNSTILE_HOSTNAMES || "")
      .split(",")
      .map((h) => h.trim())
      .filter(Boolean)
  );

  if (
    typeof token !== "string" ||
    token.length === 0 ||
    token.length > 2048 ||
    !env.TURNSTILE_SECRET ||
    expectedHostnames.size === 0
  ) {
    return false;
  }

  const params = new URLSearchParams({
    secret: env.TURNSTILE_SECRET,
    response: token,
  });
  if (clientIp) {
    params.set("remoteip", clientIp);
  }

  try {
    const res = await fetch(TURNSTILE_SITEVERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      signal: AbortSignal.timeout(10_000),
      body: params,
    });
    if (!res.ok) {
      console.error(JSON.stringify({ message: "turnstile http error", status: res.status }));
      return false;
    }
    const result = (await res.json()) as {
      success?: boolean;
      action?: string;
      hostname?: string;
    };
    return (
      result.success === true &&
      result.action === expectedAction &&
      typeof result.hostname === "string" &&
      expectedHostnames.has(result.hostname)
    );
  } catch (err) {
    console.error(
      JSON.stringify({
        message: "turnstile verify failed",
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return false;
  }
}

interface AskPayload {
  mode?: unknown;
  tutorMode?: unknown;
  source?: unknown;
  question?: unknown;
  conceptLabel?: unknown;
  dooQuestion?: unknown;
  explanation?: unknown;
  videoTitle?: unknown;
  videoChannel?: unknown;
  timestamp?: unknown;
  currentSeconds?: unknown;
  transcriptContext?: unknown;
  notesSummary?: unknown;
  lessonContext?: unknown;
  history?: unknown;
  turnstileToken?: unknown;
}

function formatLessonContextBrief(raw: unknown): string {
  if (!raw || typeof raw !== "object") return "";
  const ctx = raw as Record<string, unknown>;
  const lines: string[] = [];

  const str = (v: unknown, max: number) =>
    typeof v === "string" && v.trim() ? v.trim().slice(0, max) : "";

  const courseLabel = str(ctx.courseLabel, 80);
  const lessonSummary = str(ctx.lessonSummary, 400);
  const learnerLevel = str(ctx.learnerLevel, 24).toLowerCase();
  const activeTitle = str(ctx.activeConceptTitle, 120);
  const activeDesc = str(ctx.activeConceptDesc, 320);
  const activeQ = str(ctx.activeConceptQuestion, 240);
  const prereqs = Array.isArray(ctx.prerequisites)
    ? ctx.prerequisites
        .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
        .map((p) => p.trim().slice(0, 60))
        .slice(0, 6)
    : [];
  const roadmap = Array.isArray(ctx.conceptRoadmap)
    ? ctx.conceptRoadmap
        .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
        .map((p) => p.trim().slice(0, 80))
        .slice(0, 10)
    : [];
  const missed = Array.isArray(ctx.missedConcepts)
    ? ctx.missedConcepts
        .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
        .map((p) => p.trim().slice(0, 100))
        .slice(0, 4)
    : [];
  const snapsSummary = str(ctx.snapsSummary, 400);
  const quizScore = str(ctx.latestQuizScore, 30);

  if (courseLabel) lines.push(`Course / Track: ${courseLabel}`);
  if (learnerLevel === "beginner" || learnerLevel === "intermediate" || learnerLevel === "advanced") {
    const levelGuide =
      learnerLevel === "beginner"
        ? "beginner (use concrete analogies first, avoid unexplained jargon, show tiny examples)"
        : learnerLevel === "advanced"
          ? "advanced (be precise, cover edge cases, invariants, or complexity cleanly)"
          : "intermediate (connect intuition to exact mechanics and practical trade-offs)";
    lines.push(`Learner Level: ${levelGuide}`);
  }
  if (lessonSummary) lines.push(`Lesson Overview: ${lessonSummary}`);
  if (activeTitle) {
    lines.push(
      `Active Concept Right Now: "${activeTitle}"${activeDesc ? ` — ${activeDesc}` : ""}`
    );
  }
  if (activeQ) lines.push(`Core Intuition Check: ${activeQ}`);
  if (prereqs.length > 0) lines.push(`Prerequisites for This Concept: ${prereqs.join(", ")}`);
  if (roadmap.length > 0) lines.push(`Lesson Concept Arc: ${roadmap.join(" -> ")}`);
  if (quizScore) lines.push(`Latest Quiz Score: ${quizScore}`);
  if (missed.length > 0) lines.push(`Diagnosed Confusion Spots: ${missed.join("; ")}`);
  if (snapsSummary) lines.push(`Captured Frame Captions: ${snapsSummary}`);

  return lines.length > 0 ? `VERIFIED LESSON BRIEF:\n${lines.map((l) => `- ${l}`).join("\n")}` : "";
}

type TutorModeId = "guide" | "eli5" | "steps" | "quiz" | "debug";

function parseTutorMode(raw: unknown): TutorModeId {
  if (
    raw === "guide" ||
    raw === "eli5" ||
    raw === "steps" ||
    raw === "quiz" ||
    raw === "debug"
  ) {
    return raw;
  }
  return "guide";
}

function buildTutorModeInstructions(tutorMode: TutorModeId): string {
  switch (tutorMode) {
    case "eli5":
      return [
        "TEACHING MODE: EXPLAIN SIMPLY (ELI5).",
        "- Sentence 1: Give the core answer in warm, crystal-clear plain English with zero jargon.",
        "- Next: Share ONE vivid, memorable everyday analogy tied directly to the active concept.",
        "- Then: 2-3 tight bullets mapping each piece of the analogy back to the real term, formula, or code symbol.",
        "- Close with: '> **Key takeaway:** ...' (one sentence the student can recall in an exam).",
      ].join("\n");
    case "steps":
      return [
        "TEACHING MODE: STEP-BY-STEP WALKTHROUGH.",
        "- Sentence 1: Bold the exact goal or result we're building toward.",
        "- Next: 3-5 numbered steps ('1. ', '2. ', ...) showing **what happens** AND **why it matters**.",
        "- Include a tiny, cleanly commented fenced code block (e.g., ```python) or worked numeric/algebraic example whenever applicable.",
        "- Close with: '> **Key takeaway:** ...' summarizing the reusable pattern.",
      ].join("\n");
    case "quiz":
      return [
        "TEACHING MODE: INTERACTIVE TUTOR QUIZ.",
        "- If the student just answered your previous question: grade it warmly in 1 sentence, pinpoint the exact reasoning behind the right choice, and ask 1 slightly deeper follow-up.",
        "- Otherwise: write exactly 1 sharp conceptual MCQ (A, B, C, D) testing genuine cause-and-effect understanding of the active concept — NEVER reveal the answer yet.",
        "- Make distractors realistic misconceptions students actually fall for.",
        "- Close with: '> **Hint:** ...' (a gentle nudge without spoiling the letter).",
      ].join("\n");
    case "debug":
      return [
        "TEACHING MODE: MISTAKE & KNOWLEDGE-GAP FIXER.",
        "- Sentence 1: Directly name the exact misconception, bug, or blind spot causing confusion.",
        "- Include a crisp 2-column Markdown table ('| Common Mistake | What Actually Happens |') OR a short wrong-vs-right fenced code block.",
        "- Add 2 short bullets explaining the root *why* (referencing any prerequisite or saved note that connects).",
        "- Close with: '> **Sanity check:** ...' (one fast rule of thumb to catch this mistake next time).",
      ].join("\n");
    case "guide":
    default:
      return [
        "TEACHING MODE: SOCRATIC GUIDE.",
        "- Do NOT spoil the full final answer immediately when the student asks to solve or reason through something.",
        "- Sentence 1: Anchor warmly on the exact prerequisite or active concept idea that unlocks this step.",
        "- Next: 2 concise clue bullets highlighting the relationship (bold key terms, inline '`code`' for symbols).",
        "- Include a tiny concrete contrast or mini-example if it unlocks intuition without giving everything away.",
        "- Close with: '> **Think about this:** ...' — ONE crisp guiding question that leads straight to the next aha! moment.",
      ].join("\n");
  }
}

interface FeynmanXray {
  score: number;
  nailed: string[];
  misconception: { quote: string; issue: string } | null;
  missingLink: string;
  socraticProbe: string;
  encouragement: string;
}

function sanitizeFeynmanJson(rawText: string): FeynmanXray | null {
  const jsonStart = rawText.indexOf("{");
  const jsonEnd = rawText.lastIndexOf("}");
  if (jsonStart === -1 || jsonEnd === -1) return null;
  const parsed = JSON.parse(rawText.slice(jsonStart, jsonEnd + 1)) as Record<string, unknown>;
  const rawScore = Number(parsed.score);
  const score = Number.isFinite(rawScore)
    ? Math.max(0, Math.min(100, Math.round(rawScore)))
    : 50;
  const nailed = Array.isArray(parsed.nailed)
    ? parsed.nailed
        .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
        .map((s) => s.trim().slice(0, 80))
        .slice(0, 4)
    : [];
  let misconception: { quote: string; issue: string } | null = null;
  if (parsed.misconception && typeof parsed.misconception === "object") {
    const m = parsed.misconception as Record<string, unknown>;
    const issue = typeof m.issue === "string" ? m.issue.trim().slice(0, 240) : "";
    const quote = typeof m.quote === "string" ? m.quote.trim().slice(0, 140) : "";
    if (issue) {
      misconception = { quote, issue };
    }
  }
  const missingLink =
    typeof parsed.missingLink === "string"
      ? parsed.missingLink.trim().slice(0, 260)
      : "";
  const socraticProbe =
    typeof parsed.socraticProbe === "string" && parsed.socraticProbe.trim().length > 0
      ? parsed.socraticProbe.trim().slice(0, 240)
      : "How would you test that idea with a tiny concrete example?";
  const encouragement =
    typeof parsed.encouragement === "string" && parsed.encouragement.trim().length > 0
      ? parsed.encouragement.trim().slice(0, 180)
      : "Awesome effort teaching it out loud — explaining reveals what sticks!";
  return { score, nailed, misconception, missingLink, socraticProbe, encouragement };
}

async function handleGuestAskPost(
  request: Request,
  env: WorkerEnv,
  origin: string | null
): Promise<Response> {
  if (!env.GROQ_API_KEY) {
    return jsonResponse({ error: "AI service secret is not configured yet." }, 503, origin);
  }

  let body: AskPayload;
  try {
    body = (await request.json()) as AskPayload;
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400, origin);
  }

  const clientIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    null;

  // Fail-closed Cloudflare Turnstile check before any unauthenticated AI spend
  const humanOk = await verifyTurnstileToken(body.turnstileToken, env, clientIp, "ask_ai");
  if (!humanOk) {
    return jsonResponse(
      { error: "Human verification failed. Please complete the Cloudflare check and retry." },
      403,
      origin
    );
  }

  const question = typeof body.question === "string" ? body.question.trim() : "";
  if (!question || question.length > 600) {
    return jsonResponse(
      { error: "Please enter a concise trial question (max 600 characters)." },
      400,
      origin
    );
  }

  // Global daily safety cap (max 150 guest asks per 24h)
  const globalStub = env.QUOTA.get(env.QUOTA.idFromName("guest-ask-global-v1"));
  const globalOk = await globalStub.hitRateLimit(150, 24 * 60 * 60 * 1000);
  if (!globalOk) {
    return jsonResponse(
      {
        error: "Free guest trial is busy today — sign in with Google to continue with 5 free asks.",
        requireLogin: true,
      },
      429,
      origin
    );
  }

  // Per-IP limit: max 2 guest asks per 24h (allows 2 visitors on shared campus Wi-Fi)
  const ipHashBuf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`guest-${clientIp || "unknown-ip"}`)
  );
  const ipKey = bytesToBase64Url(new Uint8Array(ipHashBuf)).slice(0, 24);
  const ipStub = env.QUOTA.get(env.QUOTA.idFromName(`guest-ip-${ipKey}`));
  const ipOk = await ipStub.hitRateLimit(2, 24 * 60 * 60 * 1000);
  if (!ipOk) {
    return jsonResponse(
      {
        error: "You've used your free guest ask — sign in with Google to unlock 5 more!",
        requireLogin: true,
      },
      429,
      origin
    );
  }

  const videoTitle =
    typeof body.videoTitle === "string" ? body.videoTitle.slice(0, 140) : "YouTube lesson";
  const videoChannel =
    typeof body.videoChannel === "string" ? body.videoChannel.slice(0, 80) : "YouTube";
  const timestamp =
    typeof body.timestamp === "string" ? body.timestamp.slice(0, 16) : "00:00";
  const transcriptContext =
    typeof body.transcriptContext === "string"
      ? body.transcriptContext.trim().slice(0, 2200)
      : "";
  const notesSummary =
    typeof body.notesSummary === "string" ? body.notesSummary.trim().slice(0, 900) : "";
  const lessonBrief = formatLessonContextBrief(body.lessonContext);
  const tutorMode = parseTutorMode(body.tutorMode);

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: env.GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [
          {
            role: "system",
            content: [
              "You are Doo, a warm, razor-sharp, deeply knowledgeable study tutor inside QuietDesk.",
              `The student is watching "${videoTitle}" by ${videoChannel} at timestamp ${timestamp}.`,
              lessonBrief,
              transcriptContext
                ? `TRANSCRIPT EXCERPT (primary source — quote concepts accurately):\n"""${transcriptContext}"""`
                : "",
              notesSummary
                ? `STUDENT'S SAVED NOTES (reference organically if helpful):\n"""${notesSummary}"""`
                : "",
              buildTutorModeInstructions(tutorMode),
              "Quality & honesty rules (strict): Never open with filler ('Great question!', 'Sure!'). Ground explanations directly in the verified lesson brief & active concept. Never pretend to see video frames or timestamps not given above. Use crisp Markdown optimized for a narrow study sidebar (~130-190 words).",
            ]
              .filter(Boolean)
              .join("\n\n"),
          },
          { role: "user", content: question },
        ],
        temperature: 0.28,
        max_tokens: 700,
        reasoning_effort: "low",
      }),
    });
    if (!groqRes.ok) {
      return jsonResponse(
        { error: "Groq AI is temporarily unavailable. Please retry in a moment." },
        502,
        origin
      );
    }
    const payload = (await groqRes.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply =
      payload.choices?.[0]?.message?.content?.trim() ||
      "Try rephrasing your question slightly!";
    console.log(JSON.stringify({ message: "guest ask ok" }));
    return jsonResponse({ reply, guestTrialUsed: true }, 200, origin);
  } catch (err) {
    console.error(
      JSON.stringify({
        message: "guest groq error",
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return jsonResponse({ error: "Network error reaching Groq AI." }, 502, origin);
  }
}

interface GeneratedQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  hintSeconds: number;
}

function sanitizeQuizJson(rawText: string, fallbackSeconds: number): GeneratedQuestion[] {
  const jsonStart = rawText.indexOf("{");
  const jsonEnd = rawText.lastIndexOf("}");
  if (jsonStart === -1 || jsonEnd === -1) return [];
  const parsed = JSON.parse(rawText.slice(jsonStart, jsonEnd + 1)) as {
    quiz?: unknown;
  };
  if (!Array.isArray(parsed.quiz)) return [];
  return parsed.quiz
    .slice(0, 4)
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const q = item as Record<string, unknown>;
      const question = typeof q.question === "string" ? q.question.trim() : "";
      const options = Array.isArray(q.options)
        ? q.options.filter((o): o is string => typeof o === "string").slice(0, 4)
        : [];
      const correctIndex =
        typeof q.correctIndex === "number" &&
        q.correctIndex >= 0 &&
        q.correctIndex < options.length
          ? Math.floor(q.correctIndex)
          : 0;
      const explanation = typeof q.explanation === "string" ? q.explanation.trim() : "";
      const hintSeconds =
        typeof q.hintSeconds === "number" && q.hintSeconds >= 0
          ? Math.floor(q.hintSeconds)
          : fallbackSeconds;
      if (!question || options.length < 2) return null;
      return { question, options, correctIndex, explanation, hintSeconds };
    })
    .filter((q): q is GeneratedQuestion => q !== null);
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const clean = pem
    .replace(/-----BEGIN PRIVATE KEY-----/g, "")
    .replace(/-----END PRIVATE KEY-----/g, "")
    .replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

let cachedFsToken: { token: string; expiresAt: number } | null = null;

async function getFirestoreAccessToken(serviceAccountJson: string): Promise<string> {
  const nowSec = Math.floor(Date.now() / 1000);
  if (cachedFsToken && cachedFsToken.expiresAt > nowSec + 60) {
    return cachedFsToken.token;
  }

  const sa = JSON.parse(serviceAccountJson) as {
    client_email?: string;
    private_key?: string;
    token_uri?: string;
  };
  if (!sa.client_email || !sa.private_key) {
    throw new Error("Invalid service account JSON");
  }

  const tokenUri = sa.token_uri || "https://oauth2.googleapis.com/token";
  const headerB64 = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify({ alg: "RS256", typ: "JWT" }))
  );
  const claimB64 = bytesToBase64Url(
    new TextEncoder().encode(
      JSON.stringify({
        iss: sa.client_email,
        scope: "https://www.googleapis.com/auth/datastore",
        aud: tokenUri,
        exp: nowSec + 3600,
        iat: nowSec,
      })
    )
  );

  const signingKey = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = new Uint8Array(
    await crypto.subtle.sign(
      "RSASSA-PKCS1-v1_5",
      signingKey,
      new TextEncoder().encode(`${headerB64}.${claimB64}`)
    )
  );
  const jwt = `${headerB64}.${claimB64}.${bytesToBase64Url(sig)}`;

  const res = await fetch(tokenUri, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    signal: AbortSignal.timeout(10_000),
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });
  if (!res.ok) {
    throw new Error(`OAuth token exchange failed (${res.status})`);
  }
  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error("Missing access_token");
  }
  cachedFsToken = {
    token: data.access_token,
    expiresAt: nowSec + Math.min(Number(data.expires_in) || 3600, 3600),
  };
  return data.access_token;
}

async function writeContactToFirestore(
  env: WorkerEnv,
  record: {
    id: string;
    createdAt: string;
    name: string;
    email: string;
    topic: string;
    relatedUrl: string | null;
    message: string;
    uid: string | null;
  }
): Promise<boolean> {
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    return false;
  }
  try {
    const accessToken = await getFirestoreAccessToken(env.FIREBASE_SERVICE_ACCOUNT_JSON);
    const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      env.FIREBASE_PROJECT_ID
    )}/databases/(default)/documents/quietdesk_contacts?documentId=${encodeURIComponent(
      record.id
    )}`;
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        fields: {
          name: { stringValue: record.name },
          email: { stringValue: record.email },
          topic: { stringValue: record.topic },
          relatedUrl: record.relatedUrl
            ? { stringValue: record.relatedUrl }
            : { nullValue: null },
          message: { stringValue: record.message },
          uid: record.uid ? { stringValue: record.uid } : { nullValue: null },
          status: { stringValue: "new" },
          source: { stringValue: "quietdesk-web" },
          createdAt: { timestampValue: record.createdAt },
        },
      }),
    });
    if (!res.ok) {
      console.error(
        JSON.stringify({ message: "firestore write failed", status: res.status })
      );
      return false;
    }
    return true;
  } catch (err) {
    console.error(
      JSON.stringify({
        message: "firestore write exception",
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return false;
  }
}

const VALID_CONTACT_TOPICS = new Set([
  "general",
  "bug",
  "creator_copyright",
  "suggestion",
]);

async function handleContactPost(
  request: Request,
  env: WorkerEnv,
  origin: string | null
): Promise<Response> {
  let body: {
    name?: unknown;
    email?: unknown;
    topic?: unknown;
    relatedUrl?: unknown;
    message?: unknown;
    turnstileToken?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400, origin);
  }

  const clientIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    null;

  // Fail-closed Cloudflare Turnstile check before accepting any message
  const humanOk = await verifyTurnstileToken(body.turnstileToken, env, clientIp, "contact");
  if (!humanOk) {
    return jsonResponse(
      {
        error:
          "Human verification failed. Please complete the Cloudflare check and try again.",
      },
      403,
      origin
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim() : "";
  const topicRaw = typeof body.topic === "string" ? body.topic.trim() : "general";
  const topic = VALID_CONTACT_TOPICS.has(topicRaw) ? topicRaw : "general";
  const relatedRaw = typeof body.relatedUrl === "string" ? body.relatedUrl.trim() : "";
  const message = typeof body.message === "string" ? body.message.trim() : "";

  if (name.length < 1 || name.length > 80) {
    return jsonResponse(
      { error: "Please enter your name (max 80 characters)." },
      400,
      origin
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    return jsonResponse({ error: "Please enter a valid email address." }, 400, origin);
  }
  let relatedUrl: string | null = null;
  if (relatedRaw) {
    if (relatedRaw.length > 300) {
      return jsonResponse({ error: "Related URL is too long (max 300 characters)." }, 400, origin);
    }
    try {
      const parsed = new URL(relatedRaw);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
        throw new Error("Invalid protocol");
      }
      relatedUrl = parsed.toString();
    } catch {
      return jsonResponse(
        { error: "Related link must be a valid https:// or http:// URL." },
        400,
        origin
      );
    }
  }
  if (message.length < 10 || message.length > 2500) {
    return jsonResponse(
      { error: "Please write a message between 10 and 2,500 characters." },
      400,
      origin
    );
  }

  // Per-IP sliding-window rate limit (max 5 submissions per hour)
  const ipHashBuf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(clientIp || "unknown-ip")
  );
  const ipKey = bytesToBase64Url(new Uint8Array(ipHashBuf)).slice(0, 24);
  const rateStub = env.QUOTA.get(env.QUOTA.idFromName(`contact-rl-${ipKey}`));
  const allowed = await rateStub.hitRateLimit(5, 60 * 60 * 1000);
  if (!allowed) {
    return jsonResponse(
      { error: "You've sent several messages recently. Please wait a bit before trying again." },
      429,
      origin
    );
  }

  // Optional verified UID if the visitor is signed in
  let uid: string | null = null;
  const authHeader = request.headers.get("Authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (match) {
    try {
      const verified = await verifyFirebaseIdToken(match[1], env.FIREBASE_PROJECT_ID);
      uid = verified.uid;
    } catch {
      uid = null;
    }
  }

  const id = `qd_${Date.now().toString(36)}_${crypto.randomUUID().slice(0, 8)}`;
  const createdAt = new Date().toISOString();

  const firestoreSaved = await writeContactToFirestore(env, {
    id,
    createdAt,
    name,
    email,
    topic,
    relatedUrl,
    message,
    uid,
  });

  // Always retain a durable copy in SQLite DO so no verified message is ever lost
  const inboxStub = env.QUOTA.get(env.QUOTA.idFromName("contact-inbox-v1"));
  await inboxStub.saveContactMessage({
    id,
    createdAt,
    name,
    email,
    topic,
    relatedUrl,
    message,
    uid,
    firestoreSaved,
  });

  console.log(
    JSON.stringify({ message: "contact received", id, topic, firestoreSaved })
  );

  return jsonResponse({ ok: true, id, savedToFirestore: firestoreSaved }, 200, origin);
}

interface VideoIntentVerdict {
  isEducational: boolean;
  alignment: "aligned" | "adjacent_study" | "off_topic" | "entertainment";
  confidence: number;
  detectedSubject: string;
  reason: string;
  suggestedAction: "allow" | "warn_switch" | "block";
  dooMessage: string;
  videoTitle: string;
  videoChannel: string;
}

function isValidYouTubeId(id: string): boolean {
  return /^[A-Za-z0-9_-]{11}$/.test(id);
}

async function handleCheckVideoPost(
  request: Request,
  env: WorkerEnv,
  origin: string | null
): Promise<Response> {
  let body: { videoId?: unknown; intendedTopic?: unknown };
  try {
    body = (await request.json()) as { videoId?: unknown; intendedTopic?: unknown };
  } catch {
    return jsonResponse({ error: "Invalid JSON body." }, 400, origin);
  }

  const videoId = typeof body.videoId === "string" ? body.videoId.trim() : "";
  if (!isValidYouTubeId(videoId)) {
    return jsonResponse({ error: "Invalid YouTube video ID." }, 400, origin);
  }

  const intendedTopic =
    typeof body.intendedTopic === "string" && body.intendedTopic.trim()
      ? body.intendedTopic.trim().slice(0, 120)
      : "Focused studying";

  // Lightweight per-IP rate limit (max 40 checks / hour)
  const clientIp =
    request.headers.get("CF-Connecting-IP") ||
    request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
    "unknown-ip";
  const ipHashBuf = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`intent-${clientIp}`)
  );
  const ipKey = bytesToBase64Url(new Uint8Array(ipHashBuf)).slice(0, 24);
  const rateStub = env.QUOTA.get(env.QUOTA.idFromName(`intent-rl-${ipKey}`));
  const ok = await rateStub.hitRateLimit(40, 60 * 60 * 1000);
  if (!ok) {
    return jsonResponse({ error: "Too many video checks right now. Try again shortly." }, 429, origin);
  }

  // Always fetch authoritative video metadata directly from YouTube oEmbed server-side
  let videoTitle = "";
  let videoChannel = "";
  try {
    const oeRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (!oeRes.ok) {
      return jsonResponse({ error: "Could not verify video metadata." }, 404, origin);
    }
    const oe = (await oeRes.json()) as { title?: string; author_name?: string };
    videoTitle = (oe.title || "").slice(0, 180);
    videoChannel = (oe.author_name || "YouTube").slice(0, 100);
  } catch {
    return jsonResponse({ error: "YouTube metadata lookup timed out." }, 502, origin);
  }

  if (!env.GROQ_API_KEY) {
    return jsonResponse({ error: "Classifier unavailable." }, 503, origin);
  }

  try {
    const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        model: env.GROQ_MODEL || "openai/gpt-oss-120b",
        temperature: 0.1,
        max_tokens: 320,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'You are QuietDesk\'s Study Intent Guard. Compare what the learner INTENDS to study against the ACTUAL YouTube video title and channel. Strictly block pure entertainment, gaming challenges (e.g., MrBeast, GTA, Minecraft survival, stunts), pranks, vlogs, music videos, memes, reaction videos, sports highlights, and drama — even if they look viral or mention money/science clickbait. Allow genuine lectures, tutorials, courses, educational explainers, coding walkthroughs, documentaries, and exam prep. If educational but a DIFFERENT subject from the learner\'s intent, return alignment="adjacent_study" and suggestedAction="warn_switch". If pure entertainment/distraction, return isEducational=false, alignment="entertainment", suggestedAction="block". If educational and matches intent, return isEducational=true, alignment="aligned", suggestedAction="allow". Respond ONLY with valid JSON: {"isEducational":true,"alignment":"aligned","confidence":92,"detectedSubject":"Calculus","reason":"one concise sentence comparing intent vs actual video","suggestedAction":"allow","dooMessage":"short warm calm 1-sentence message from Doo"}',
          },
          {
            role: "user",
            content: `Intended study topic: "${intendedTopic}"\nActual YouTube video title: "${videoTitle}"\nChannel: "${videoChannel}"`,
          },
        ],
      }),
    });

    if (!groqRes.ok) {
      return jsonResponse({ error: "Intent classifier upstream error." }, 502, origin);
    }

    const payload = (await groqRes.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = payload.choices?.[0]?.message?.content || "";
    const js = raw.indexOf("{");
    const je = raw.lastIndexOf("}");
    if (js === -1 || je === -1) {
      return jsonResponse({ error: "Malformed classifier response." }, 502, origin);
    }
    const parsed = JSON.parse(raw.slice(js, je + 1)) as Record<string, unknown>;
    const alignmentRaw = String(parsed.alignment || "off_topic");
    const alignment: VideoIntentVerdict["alignment"] =
      alignmentRaw === "aligned" ||
      alignmentRaw === "adjacent_study" ||
      alignmentRaw === "off_topic" ||
      alignmentRaw === "entertainment"
        ? alignmentRaw
        : "off_topic";
    const isEducational = Boolean(parsed.isEducational) && alignment !== "entertainment";
    const suggestedAction: VideoIntentVerdict["suggestedAction"] = !isEducational
      ? "block"
      : alignment === "adjacent_study"
        ? "warn_switch"
        : alignment === "off_topic"
          ? "block"
          : "allow";

    const verdict: VideoIntentVerdict = {
      isEducational,
      alignment,
      confidence: Math.max(0, Math.min(100, Math.round(Number(parsed.confidence) || 75))),
      detectedSubject:
        typeof parsed.detectedSubject === "string" && parsed.detectedSubject.trim()
          ? parsed.detectedSubject.trim().slice(0, 60)
          : isEducational
            ? "General Education"
            : "Entertainment",
      reason:
        typeof parsed.reason === "string" && parsed.reason.trim()
          ? parsed.reason.trim().slice(0, 220)
          : isEducational
            ? "This looks like an educational video."
            : "This looks like entertainment rather than study content.",
      suggestedAction,
      dooMessage:
        typeof parsed.dooMessage === "string" && parsed.dooMessage.trim()
          ? parsed.dooMessage.trim().slice(0, 180)
          : suggestedAction === "block"
            ? "Let's save entertainment for break time and stay locked in on your study goal."
            : "Nice — this matches a focused learning session.",
      videoTitle,
      videoChannel,
    };

    console.log(
      JSON.stringify({
        message: "intent check",
        videoId,
        alignment: verdict.alignment,
        action: verdict.suggestedAction,
      })
    );
    return jsonResponse({ ok: true, verdict }, 200, origin);
  } catch (err) {
    console.error(
      JSON.stringify({
        message: "intent check error",
        error: err instanceof Error ? err.message : String(err),
      })
    );
    return jsonResponse({ error: "Could not classify video right now." }, 502, origin);
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const origin = request.headers.get("Origin");
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (request.method === "GET" && url.pathname === "/health") {
      return jsonResponse({ ok: true, service: "quietdesk-ask" }, 200, origin);
    }

    if (url.pathname === "/ab/hero") {
      const abStub = env.QUOTA.get(env.QUOTA.idFromName("hero-ab-v1"));
      if (request.method === "GET") {
        const result = await abStub.heroAbPick();
        return new Response(
          JSON.stringify({
            ...result,
            policy:
              result.mode === "warmup"
                ? "Balanced warm-up until each variant reaches 10 impressions"
                : "80% traffic to leading variant, 20% exploration across challengers",
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "Cache-Control": "no-store",
              ...corsHeaders(origin),
            },
          }
        );
      }

      if (request.method === "POST") {
        let body: { variant?: unknown; event?: unknown };
        try {
          body = (await request.json()) as { variant?: unknown; event?: unknown };
        } catch {
          return jsonResponse({ error: "Invalid JSON body." }, 400, origin);
        }
        const v = typeof body.variant === "string" ? body.variant : "";
        const ev = typeof body.event === "string" ? body.event : "";
        if ((v !== "A" && v !== "B" && v !== "C") || (ev !== "impression" && ev !== "engage" && ev !== "cta")) {
          return jsonResponse({ error: "Invalid variant or event." }, 400, origin);
        }

        const clientIp =
          request.headers.get("CF-Connecting-IP") ||
          request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
          "unknown-ip";
        const ipHashBuf = await crypto.subtle.digest(
          "SHA-256",
          new TextEncoder().encode(`ab-${clientIp}`)
        );
        const ipKey = bytesToBase64Url(new Uint8Array(ipHashBuf)).slice(0, 24);
        const rateStub = env.QUOTA.get(env.QUOTA.idFromName(`ab-rl-${ipKey}`));
        const ok = await rateStub.hitRateLimit(24, 60_000);
        if (!ok) {
          return jsonResponse({ ok: false, error: "Rate limited." }, 429, origin);
        }

        const snap = await abStub.heroAbRecord(v, ev);
        return jsonResponse({ ok: true, ...snap }, 200, origin);
      }

      return jsonResponse({ error: "Method not allowed." }, 405, origin);
    }

    if (request.method === "POST" && url.pathname === "/contact") {
      try {
        return await handleContactPost(request, env, origin);
      } catch (err) {
        console.error(
          JSON.stringify({
            message: "contact handler error",
            error: err instanceof Error ? err.message : String(err),
          })
        );
        return jsonResponse({ error: "Could not send message right now." }, 500, origin);
      }
    }

    if (request.method === "POST" && url.pathname === "/guest-ask") {
      try {
        return await handleGuestAskPost(request, env, origin);
      } catch (err) {
        console.error(
          JSON.stringify({
            message: "guest-ask handler error",
            error: err instanceof Error ? err.message : String(err),
          })
        );
        return jsonResponse({ error: "Could not process guest trial ask." }, 500, origin);
      }
    }

    if (request.method === "POST" && url.pathname === "/check-video") {
      try {
        return await handleCheckVideoPost(request, env, origin);
      } catch (err) {
        console.error(
          JSON.stringify({
            message: "check-video handler error",
            error: err instanceof Error ? err.message : String(err),
          })
        );
        return jsonResponse({ error: "Could not verify video intent." }, 500, origin);
      }
    }

    try {
      const authHeader = request.headers.get("Authorization") || "";
      const match = authHeader.match(/^Bearer\s+(.+)$/i);
      if (!match) {
        return jsonResponse(
          { error: "Please sign in with Google or Email to use Ask AI." },
          401,
          origin
        );
      }

      let uid: string;
      try {
        const verified = await verifyFirebaseIdToken(match[1], env.FIREBASE_PROJECT_ID);
        uid = verified.uid;
      } catch {
        return jsonResponse(
          { error: "Your session expired. Please sign in again." },
          401,
          origin
        );
      }

      const maxAsks = Math.max(1, Number(env.MAX_ASKS) || 5);
      const stub = env.QUOTA.get(env.QUOTA.idFromName(uid));

      if (request.method === "GET") {
        const st = await stub.status();
        return jsonResponse(
          {
            usedAsks: st.used,
            remainingAsks: Math.max(0, maxAsks - st.used),
            limit: maxAsks,
            resetAt: st.resetAt,
            resetWindowHours: QUOTA_RESET_HOURS,
          },
          200,
          origin
        );
      }

      if (request.method !== "POST") {
        return jsonResponse({ error: "Method not allowed." }, 405, origin);
      }

      if (!env.GROQ_API_KEY) {
        console.error(JSON.stringify({ message: "missing GROQ_API_KEY secret" }));
        return jsonResponse(
          { error: "AI service secret is not configured yet." },
          503,
          origin
        );
      }

      let body: AskPayload;
      try {
        body = (await request.json()) as AskPayload;
      } catch {
        return jsonResponse({ error: "Invalid JSON body." }, 400, origin);
      }

      const clientIp =
        request.headers.get("CF-Connecting-IP") ||
        request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
        null;
      const humanOk = await verifyTurnstileToken(body.turnstileToken, env, clientIp);
      if (!humanOk) {
        return jsonResponse(
          { error: "Human verification failed. Please complete the Cloudflare check and retry." },
          403,
          origin
        );
      }

      const mode =
        body.mode === "quiz"
          ? "quiz"
          : body.mode === "feynman"
            ? "feynman"
            : "chat";
      const tutorMode = parseTutorMode(body.tutorMode);
      const quizSource = body.source === "notes" ? "notes" : "lesson";
      const videoTitle =
        typeof body.videoTitle === "string"
          ? body.videoTitle.slice(0, 140)
          : "YouTube lesson";
      const videoChannel =
        typeof body.videoChannel === "string" ? body.videoChannel.slice(0, 80) : "YouTube";
      const timestamp =
        typeof body.timestamp === "string" ? body.timestamp.slice(0, 16) : "00:00";
      const currentSeconds =
        typeof body.currentSeconds === "number" && body.currentSeconds >= 0
          ? Math.floor(body.currentSeconds)
          : 0;
      const transcriptContext =
        typeof body.transcriptContext === "string"
          ? body.transcriptContext.trim().slice(0, 3500)
          : "";
      const notesSummary =
        typeof body.notesSummary === "string"
          ? body.notesSummary.trim().slice(0, 1500)
          : "";

      const question = typeof body.question === "string" ? body.question.trim() : "";
      const explanation = typeof body.explanation === "string" ? body.explanation.trim() : "";
      const conceptLabel =
        typeof body.conceptLabel === "string"
          ? body.conceptLabel.trim().slice(0, 100)
          : videoTitle;
      const dooQuestion =
        typeof body.dooQuestion === "string"
          ? body.dooQuestion.trim().slice(0, 260)
          : `Explain ${conceptLabel} in your own words.`;

      if (mode === "chat" && (!question || question.length > 1000)) {
        return jsonResponse(
          { error: "Please enter a concise question (max 1,000 characters)." },
          400,
          origin
        );
      }
      if (mode === "feynman" && (explanation.length < 10 || explanation.length > 1200)) {
        return jsonResponse(
          { error: "Please share a brief explanation (10 to 1,200 characters)." },
          400,
          origin
        );
      }

      // Atomically reserve 1 of the user's allowed asks (resets every 12h)
      const reservation = await stub.reserve(maxAsks);
      if (!reservation.allowed) {
        return jsonResponse(
          {
            error: `You've used all ${maxAsks} free AI asks — resets in ${formatResetEta(
              reservation.resetAt
            )}.`,
            usedAsks: reservation.used,
            remainingAsks: 0,
            limit: maxAsks,
            resetAt: reservation.resetAt,
            resetWindowHours: QUOTA_RESET_HOURS,
          },
          429,
          origin
        );
      }

      const messages =
        mode === "feynman"
          ? [
              {
                role: "system",
                content:
                  'You are Doo, a learning-science coach running a Feynman Teach-Back X-Ray. The student just tried to teach a concept in their own words to a curious classmate. Diagnose their TRUE understanding honestly and warmly. Respond ONLY with valid JSON matching: {"score":0,"nailed":["..."],"misconception":{"quote":"short exact quote from student or empty","issue":"precise gentle correction"},"missingLink":"one crucial missing idea or empty string","socraticProbe":"one sharp follow-up question to deepen intuition","encouragement":"short warm 1-sentence note"}. If there is no real misconception, set misconception to null. Score fairly: 0-39 vague/wrong, 40-74 partial understanding, 75-100 clear intuitive mastery.',
              },
              {
                role: "user",
                content: [
                  `Lesson: "${videoTitle}" by ${videoChannel}.`,
                  `Concept being taught: "${conceptLabel}".`,
                  `Prompt Doo asked: "${dooQuestion}".`,
                  transcriptContext
                    ? `Transcript reference:\n${transcriptContext}`
                    : "",
                  `Student's explanation:\n"""${explanation}"""`,
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              },
            ]
          : mode === "quiz"
          ? [
              {
                role: "system",
                content:
                  quizSource === "notes"
                    ? 'You convert a student\'s own saved study notes into a focused comprehension quiz inside QuietDesk. Test genuine understanding of the exact concepts written in their notes (not generic trivia). Respond ONLY with valid JSON matching: {"quiz":[{"question":"...","options":["...","...","...","..."],"correctIndex":0,"explanation":"...","hintSeconds":0}]}. Produce 3 sharp MCQs (or up to 4 if notes cover enough ideas). Set hintSeconds to the closest note timestamp in seconds.'
                    : 'You generate conceptual multiple-choice comprehension quizzes for students studying YouTube lessons inside QuietDesk. Respond ONLY with valid JSON matching: {"quiz":[{"question":"...","options":["...","...","...","..."],"correctIndex":0,"explanation":"...","hintSeconds":0}]}. Produce exactly 3 challenging, understanding-focused questions (not rote trivia) with concise explanations.',
              },
              {
                role: "user",
                content: [
                  `Lesson: "${videoTitle}" by ${videoChannel}.`,
                  `Current timestamp: ${timestamp} (${currentSeconds}s).`,
                  notesSummary ? `Student notes & confusion hotspots:\n${notesSummary}` : "",
                  transcriptContext
                    ? `Transcript excerpt provided by student:\n${transcriptContext}`
                    : "No transcript was pasted — base questions on the core concepts taught in this lesson.",
                ]
                  .filter(Boolean)
                  .join("\n\n"),
              },
            ]
          : (() => {
              const rawHistory = Array.isArray(body.history) ? body.history.slice(-6) : [];
              const sanitizedHistory = rawHistory
                .filter((m): m is { role: "user" | "assistant"; content: string } => {
                  if (!m || typeof m !== "object") return false;
                  const item = m as Record<string, unknown>;
                  return (
                    (item.role === "user" || item.role === "assistant") &&
                    typeof item.content === "string" &&
                    item.content.trim().length > 0
                  );
                })
                .slice(-5)
                .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));

              const lessonBrief = formatLessonContextBrief(body.lessonContext);
              return [
                {
                  role: "system",
                  content: [
                    "You are Doo, an exceptional, calm, razor-sharp 1-on-1 study tutor inside QuietDesk.",
                    `The student is actively studying "${videoTitle}" by ${videoChannel} at timestamp ${timestamp}.`,
                    lessonBrief,
                    transcriptContext
                      ? `PRIMARY SOURCE — STUDENT-PASTED TRANSCRIPT:\n"""${transcriptContext}"""`
                      : "",
                    notesSummary
                      ? `STUDENT'S SAVED NOTES SO FAR (build on these when relevant):\n"""${notesSummary}"""`
                      : "",
                    buildTutorModeInstructions(tutorMode),
                    "Quality & formatting rules (strict):",
                    "- Zero fluff openings ('Great question!', 'Sure!', 'Of course!'). Jump straight into teaching.",
                    "- Ground every explanation in the Verified Lesson Brief, active concept, prerequisites, saved notes, and transcript when provided.",
                    "- If the student has a relevant saved note or diagnosed confusion spot, weave it in naturally in one short clause (e.g., 'Building on your note about...').",
                    "- Use crisp Markdown designed for a sidebar: '**bold**' key terms, inline '`code`' for symbols/formulas, short bullets or numbered steps, and clean fenced code blocks (with language tag) or compact 2-column tables when they truly clarify.",
                    "- Never fabricate unseen slide text, screenshots, or exact timestamps that aren't in the context above.",
                    "- Target 130-230 high-signal words — dense with clarity, zero padding.",
                  ]
                    .filter(Boolean)
                    .join("\n\n"),
                },
                ...sanitizedHistory,
                { role: "user", content: question },
              ];
            })();

      let groqRes: Response;
      try {
        groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${env.GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: env.GROQ_MODEL || "openai/gpt-oss-120b",
            messages,
            temperature: mode === "quiz" ? 0.25 : 0.28,
            max_tokens: mode === "quiz" ? 1300 : 1350,
            reasoning_effort: "low",
            ...(mode === "quiz" || mode === "feynman"
              ? { response_format: { type: "json_object" } }
              : {}),
          }),
        });
      } catch (err) {
        const refunded = await stub.refund();
        console.error(
          JSON.stringify({
            message: "groq network error",
            error: err instanceof Error ? err.message : String(err),
          })
        );
        return jsonResponse(
          {
            error: "Network error reaching Groq AI. Your ask was not counted — please retry.",
            usedAsks: refunded.used,
            resetAt: refunded.resetAt,
            resetWindowHours: QUOTA_RESET_HOURS,
          },
          502,
          origin
        );
      }

      if (!groqRes.ok) {
        const refunded = await stub.refund();
        console.error(JSON.stringify({ message: "groq upstream error", status: groqRes.status }));
        return jsonResponse(
          {
            error: "Groq AI is temporarily unavailable. Your ask was not counted — please retry.",
            usedAsks: refunded.used,
            resetAt: refunded.resetAt,
            resetWindowHours: QUOTA_RESET_HOURS,
          },
          502,
          origin
        );
      }

      const payload = (await groqRes.json()) as {
        choices?: { message?: { content?: string } }[];
      };
      const rawContent = payload.choices?.[0]?.message?.content?.trim() || "";

      if (mode === "feynman") {
        let xray: FeynmanXray | null = null;
        try {
          xray = sanitizeFeynmanJson(rawContent);
        } catch {
          xray = null;
        }
        if (!xray) {
          const refunded = await stub.refund();
          return jsonResponse(
            {
              error: "Could not score your explanation — your ask was not counted. Please retry.",
              usedAsks: refunded.used,
              resetAt: refunded.resetAt,
              resetWindowHours: QUOTA_RESET_HOURS,
            },
            502,
            origin
          );
        }
        console.log(
          JSON.stringify({ message: "feynman ok", score: xray.score, usedAsks: reservation.used })
        );
        return jsonResponse(
          {
            xray,
            usedAsks: reservation.used,
            remainingAsks: Math.max(0, maxAsks - reservation.used),
            limit: maxAsks,
            resetAt: reservation.resetAt,
            resetWindowHours: QUOTA_RESET_HOURS,
          },
          200,
          origin
        );
      }

      if (mode === "quiz") {
        let quiz: GeneratedQuestion[] = [];
        try {
          quiz = sanitizeQuizJson(rawContent, currentSeconds);
        } catch {
          quiz = [];
        }
        if (quiz.length === 0) {
          const refunded = await stub.refund();
          return jsonResponse(
            {
              error: "Could not build quiz JSON — your ask was not counted. Please try again.",
              usedAsks: refunded.used,
              resetAt: refunded.resetAt,
              resetWindowHours: QUOTA_RESET_HOURS,
            },
            502,
            origin
          );
        }
        console.log(
          JSON.stringify({ message: "quiz ok", count: quiz.length, usedAsks: reservation.used })
        );
        return jsonResponse(
          {
            quiz,
            usedAsks: reservation.used,
            remainingAsks: Math.max(0, maxAsks - reservation.used),
            limit: maxAsks,
            resetAt: reservation.resetAt,
            resetWindowHours: QUOTA_RESET_HOURS,
          },
          200,
          origin
        );
      }

      const reply =
        rawContent || "I couldn't formulate an answer — try rephrasing your question.";

      console.log(
        JSON.stringify({ message: "ask ok", usedAsks: reservation.used, limit: maxAsks })
      );

      return jsonResponse(
        {
          reply,
          usedAsks: reservation.used,
          remainingAsks: Math.max(0, maxAsks - reservation.used),
          limit: maxAsks,
          resetAt: reservation.resetAt,
          resetWindowHours: QUOTA_RESET_HOURS,
        },
        200,
        origin
      );
    } catch (err) {
      console.error(
        JSON.stringify({
          message: "unhandled worker error",
          error: err instanceof Error ? err.message : String(err),
        })
      );
      return jsonResponse({ error: "Internal server error." }, 500, origin);
    }
  },
} satisfies ExportedHandler<WorkerEnv>;
