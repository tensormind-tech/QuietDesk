import type { LessonConceptGraph } from "@/data/conceptGraphs";

export interface StudyNote {
  id: string;
  timestamp: string;
  seconds: number;
  text: string;
  kind?: "note" | "ai";
  conceptId?: string;
  conceptLabel?: string;
  dismissedConceptId?: string;
}

export interface ConceptSuggestion {
  conceptId: string;
  conceptLabel: string;
  confidence: number;
  matchedTerms: string[];
  isFromGraph: boolean;
}

export interface RevisionCard {
  id: string;
  noteId: string;
  videoId: string;
  videoTitle: string;
  timestamp: string;
  seconds: number;
  conceptLabel: string;
  front: string;
  back: string;
  status: "new" | "learning" | "mastered";
  reviews: number;
  nextReviewAt: number; // epoch ms
  createdAt: number;
}

export interface NoteQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  noteTimestamp: string;
  hintSeconds: number;
  conceptLabel?: string;
}

const REVISION_CARDS_KEY = "quietdesk-revision-cards-v1";

interface DomainConceptDef {
  id: string;
  label: string;
  phrases: string[];
  keywords: string[];
}

/** Curated domain concept dictionary so automatic detection works even on custom/non-flagship YouTube videos */
const DOMAIN_CONCEPTS: DomainConceptDef[] = [
  {
    id: "concept-vector-direction",
    label: "Vector Direction",
    phrases: ["vector direction", "direction of a vector", "direction depends", "unit vector"],
    keywords: ["vector", "direction", "angle", "theta", "slope", "atan", "orientation"],
  },
  {
    id: "concept-vector-magnitude",
    label: "Vector Magnitude",
    phrases: ["vector magnitude", "length of a vector", "vector length", "euclidean norm"],
    keywords: ["magnitude", "norm", "length", "pythagorean", "hypotenuse", "vector"],
  },
  {
    id: "concept-dot-product",
    label: "Dot Product",
    phrases: ["dot product", "inner product", "scalar product", "projection"],
    keywords: ["dot", "projection", "cosine", "orthogonal", "perpendicular", "vector"],
  },
  {
    id: "concept-linear-combo",
    label: "Linear Combinations & Span",
    phrases: ["linear combination", "basis vector", "vector space"],
    keywords: ["span", "basis", "scalar", "plane", "collinear"],
  },
  {
    id: "concept-derivative",
    label: "Derivatives & Rate of Change",
    phrases: ["rate of change", "instantaneous slope", "chain rule", "product rule"],
    keywords: ["derivative", "slope", "tangent", "differentiate", "velocity", "dx"],
  },
  {
    id: "concept-integral",
    label: "Integrals & Accumulation",
    phrases: ["area under the curve", "fundamental theorem", "riemann sum"],
    keywords: ["integral", "antiderivative", "accumulate", "area", "ring", "slice"],
  },
  {
    id: "concept-limit",
    label: "Limits & Continuity",
    phrases: ["approaches zero", "as x approaches", "shrinking dr"],
    keywords: ["limit", "epsilon", "infinity", "continuous", "converge"],
  },
  {
    id: "concept-gradient",
    label: "Gradient & Optimization",
    phrases: ["gradient descent", "learning rate", "cost function", "local minimum"],
    keywords: ["gradient", "loss", "step", "overshoot", "steepest", "backprop"],
  },
  {
    id: "concept-neural-weights",
    label: "Weights, Bias & Activations",
    phrases: ["weighted sum", "activation function", "hidden layer"],
    keywords: ["weight", "bias", "sigmoid", "relu", "neuron", "layer", "softmax"],
  },
  {
    id: "concept-closure",
    label: "Closures & Lexical Scope",
    phrases: ["first-class function", "enclosing scope", "nested function", "free variable"],
    keywords: ["closure", "scope", "lexical", "enclosing", "decorator", "inner"],
  },
  {
    id: "concept-recursion",
    label: "Recursion & Base Case",
    phrases: ["base case", "call stack", "recursive call", "divide and conquer"],
    keywords: ["recursion", "recursive", "stack", "overflow", "subproblem"],
  },
  {
    id: "concept-bigo",
    label: "Big-O Time Complexity",
    phrases: ["time complexity", "space complexity", "worst case", "growth rate"],
    keywords: ["big-o", "complexity", "quadratic", "logarithmic", "linear", "asymptotic"],
  },
  {
    id: "concept-hash-map",
    label: "Hash Maps & Lookup",
    phrases: ["hash map", "hash table", "key-value", "constant time", "target complement"],
    keywords: ["hash", "dictionary", "lookup", "collision", "bucket", "index"],
  },
  {
    id: "concept-binary-search",
    label: "Binary Search",
    phrases: ["binary search", "sorted array", "half the search"],
    keywords: ["binary", "midpoint", "sorted", "halve", "divide"],
  },
  {
    id: "concept-memory-pointers",
    label: "Memory & Pointers",
    phrases: ["memory address", "linked list", "pointer arithmetic", "heap memory"],
    keywords: ["pointer", "malloc", "address", "reference", "dereference", "node"],
  },
  {
    id: "concept-types-casting",
    label: "Data Types & Casting",
    phrases: ["type error", "type conversion", "string to int"],
    keywords: ["typeerror", "string", "integer", "float", "boolean", "cast", "input"],
  },
  {
    id: "concept-react-state",
    label: "React State & Props",
    phrases: ["state update", "re-render", "read-only props", "virtual dom"],
    keywords: ["usestate", "useeffect", "props", "state", "rerender", "jsx", "component"],
  },
  {
    id: "concept-security",
    label: "Security & Cryptography",
    phrases: ["sql injection", "two-factor", "public key", "brute force"],
    keywords: ["encryption", "hash", "cipher", "password", "phishing", "xss", "vulnerability"],
  },
];

const STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "into", "when", "where",
  "what", "which", "have", "does", "will", "would", "could", "should", "about",
  "just", "only", "also", "then", "than", "very", "more", "most", "some", "such",
  "make", "makes", "made", "need", "needs", "used", "using", "always", "never",
  "every", "each", "like", "your", "their", "they", "them", "been", "being",
  "because", "there", "here", "over", "under", "between", "after", "before",
  "depends", "depend", "means", "mean", "equals", "equal", "shows", "show",
  "works", "work", "part", "good", "note", "notes", "video", "lesson",
]);

function normalizeText(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9\s+-]/g, " ");
}

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
}

function stemMatch(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length >= 4 && b.length >= 4) {
    return a.startsWith(b.slice(0, 4)) || b.startsWith(a.slice(0, 4));
  }
  return false;
}

/** Automatically detects the strongest matching concept for any saved student note */
export function detectConceptForNote(
  text: string,
  graph: LessonConceptGraph,
  videoTitle = ""
): ConceptSuggestion | null {
  const clean = normalizeText(text);
  const tokens = tokenize(text);
  if (tokens.length === 0) return null;

  let best: ConceptSuggestion | null = null;
  let bestScore = 0;

  // 1. Score against the active video's real concept graph nodes (skip generic fallback labels unless strong match)
  for (const node of graph.nodes) {
    if (graph.isCustomFallback) continue;
    let score = 0;
    const matched: string[] = [];

    const labelLower = normalizeText(node.label);
    if (labelLower.length >= 4 && clean.includes(labelLower.trim())) {
      score += 5;
      matched.push(node.label);
    }

    for (const kw of node.keywords) {
      const kwNorm = normalizeText(kw).trim();
      if (!kwNorm) continue;
      if (kwNorm.includes(" ") && clean.includes(kwNorm)) {
        score += 4;
        matched.push(kw);
      } else if (tokens.some((t) => stemMatch(t, kwNorm))) {
        score += 2.2;
        if (!matched.includes(kw)) matched.push(kw);
      }
    }

    const labelTokens = tokenize(node.label);
    for (const lt of labelTokens) {
      if (tokens.some((t) => stemMatch(t, lt))) {
        score += 1.6;
        if (!matched.includes(lt)) matched.push(lt);
      }
    }

    if (score > bestScore && score >= 2.2) {
      bestScore = score;
      best = {
        conceptId: node.id,
        conceptLabel: node.label,
        confidence: Math.min(98, Math.round(58 + score * 6.5)),
        matchedTerms: matched.slice(0, 3),
        isFromGraph: true,
      };
    }
  }

  // 2. Score against the domain concept dictionary (e.g., catches "Vector direction depends on the angle.")
  for (const def of DOMAIN_CONCEPTS) {
    let score = 0;
    const matched: string[] = [];

    for (const phrase of def.phrases) {
      if (clean.includes(phrase)) {
        score += 5.5;
        matched.push(phrase);
      }
    }
    for (const kw of def.keywords) {
      if (tokens.some((t) => stemMatch(t, kw))) {
        score += 2.3;
        if (!matched.includes(kw)) matched.push(kw);
      }
    }
    // Slight bonus if the video title also shares the domain topic
    if (videoTitle && def.keywords.some((kw) => normalizeText(videoTitle).includes(kw))) {
      score += 0.6;
    }

    // Prefer specific domain match (like "Vector Direction") if it beats the graph node cleanly
    if (score > bestScore + (best?.isFromGraph ? 1.2 : 0) && score >= 2.8) {
      bestScore = score;
      best = {
        conceptId: def.id,
        conceptLabel: def.label,
        confidence: Math.min(97, Math.round(56 + score * 6)),
        matchedTerms: matched.slice(0, 3),
        isFromGraph: false,
      };
    }
  }

  return best;
}

export function groupNotesByConcept(notes: StudyNote[]): Array<{
  key: string;
  label: string;
  notes: StudyNote[];
}> {
  const map = new Map<string, { key: string; label: string; notes: StudyNote[] }>();
  for (const note of notes) {
    const key = note.conceptId || "__general__";
    const label = note.conceptLabel || "General Notes";
    const existing = map.get(key);
    if (existing) {
      existing.notes.push(note);
    } else {
      map.set(key, { key, label, notes: [note] });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    if (a.key === "__general__") return 1;
    if (b.key === "__general__") return -1;
    return b.notes.length - a.notes.length;
  });
}

// ===== Revision Cards (Spaced-Repetition Personal Library) =====

export function readAllRevisionCards(): RevisionCard[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(REVISION_CARDS_KEY);
    return raw ? (JSON.parse(raw) as RevisionCard[]) : [];
  } catch {
    return [];
  }
}

export function saveAllRevisionCards(cards: RevisionCard[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(REVISION_CARDS_KEY, JSON.stringify(cards.slice(-200)));
  } catch {}
}

export function buildFlashcardPrompt(note: StudyNote): string {
  const raw = note.text.trim().replace(/\s+/g, " ");
  const prefix = note.conceptLabel ? `${note.conceptLabel}: ` : "";

  const dependsMatch = raw.match(/^(.{3,55}?)\s+depends on\s+(.+)$/i);
  if (dependsMatch) {
    return `${prefix}What does ${dependsMatch[1].trim().toLowerCase()} depend on?`;
  }

  const isMatch = raw.match(/^(.{3,45}?)\s+(is|are|means)\s+(.+)$/i);
  if (isMatch) {
    return `${prefix}How would you define "${isMatch[1].trim()}"?`;
  }

  const becauseMatch = raw.match(/^(.{5,65}?)\s+because\s+(.+)$/i);
  if (becauseMatch) {
    return `${prefix}Why does ${becauseMatch[1].trim().toLowerCase()}?`;
  }

  const causeMatch = raw.match(/^(.{3,50}?)\s+(causes?|prevents?|requires?|returns?)\s+(.+)$/i);
  if (causeMatch) {
    return `${prefix}What does ${causeMatch[1].trim()} ${causeMatch[2].toLowerCase().replace(/s$/, "")}?`;
  }

  if (note.conceptLabel) {
    return `Recall your key takeaway about ${note.conceptLabel} (from ${note.timestamp}).`;
  }

  const snippet = raw.split(/\s+/).slice(0, 6).join(" ");
  return `Complete & explain this study note: "${snippet}…"`;
}

export function createRevisionCardFromNote(
  note: StudyNote,
  videoId: string,
  videoTitle: string
): RevisionCard {
  return {
    id: `rc_${note.id}`,
    noteId: note.id,
    videoId,
    videoTitle,
    timestamp: note.timestamp,
    seconds: note.seconds,
    conceptLabel: note.conceptLabel || "Key Insight",
    front: buildFlashcardPrompt(note),
    back: note.text.trim(),
    status: "new",
    reviews: 0,
    nextReviewAt: Date.now(),
    createdAt: Date.now(),
  };
}

export function gradeRevisionCard(
  cards: RevisionCard[],
  cardId: string,
  rating: "again" | "good" | "mastered"
): RevisionCard[] {
  const now = Date.now();
  const next = cards.map((card) => {
    if (card.id !== cardId) return card;
    if (rating === "again") {
      return {
        ...card,
        status: "learning" as const,
        reviews: card.reviews + 1,
        nextReviewAt: now,
      };
    }
    if (rating === "good") {
      return {
        ...card,
        status: "learning" as const,
        reviews: card.reviews + 1,
        nextReviewAt: now + 24 * 60 * 60 * 1000,
      };
    }
    return {
      ...card,
      status: "mastered" as const,
      reviews: card.reviews + 1,
      nextReviewAt: now + 4 * 24 * 60 * 60 * 1000,
    };
  });
  saveAllRevisionCards(next);
  return next;
}

// ===== Instant 1-Click Note-to-Quiz Generator =====

const GENERIC_DISTRACTORS = [
  "Only the formatting style of the code or notation",
  "A constant value that never changes with inputs",
  "The opposite rule described in the lesson",
  "An unrelated side effect that runs randomly",
  "The total memory size of the screen buffer",
  "Always zero regardless of the angle or input",
];

function rotateDeterministically<T>(arr: T[], seed: number): { items: T[]; correctIndex: number } {
  // arr[0] is always the correct answer before rotation
  const correct = arr[0];
  const unique = Array.from(new Set(arr)).slice(0, 4);
  const shift = seed % unique.length;
  const items = unique.map((_, i) => unique[(i + shift) % unique.length]);
  return { items, correctIndex: items.indexOf(correct) };
}

function cleanClause(s: string): string {
  return s.trim().replace(/[.?!]+$/, "");
}

/** Builds crisp conceptual MCQs directly from the student's saved notes (0ms, works offline too) */
export function generateLocalQuizFromNotes(
  notes: StudyNote[],
  videoTitle: string
): NoteQuizQuestion[] {
  const usable = notes.filter((n) => n.text.trim().length >= 10);
  if (usable.length === 0) return [];

  // Pool short fragments from other notes for plausible distractors
  const otherPhrases = usable
    .map((n) => {
      const m = n.text.match(/(?:depends on|is|are|means|because|requires?|returns?)\s+(.{4,65})/i);
      return cleanClause(m ? m[1] : n.text.slice(0, 58));
    })
    .filter((p) => p.length >= 4);

  return usable.slice(0, 4).map((note, idx) => {
    const raw = note.text.trim().replace(/\s+/g, " ");
    const poolDistractors = otherPhrases.filter(
      (p) => !raw.toLowerCase().includes(p.toLowerCase())
    );

    const pickDistractors = (correctText: string): string[] => {
      const out: string[] = [];
      for (const candidate of [...poolDistractors, ...GENERIC_DISTRACTORS]) {
        const clean = cleanClause(candidate);
        if (
          clean.length >= 4 &&
          clean.toLowerCase() !== correctText.toLowerCase() &&
          !out.some((o) => o.toLowerCase() === clean.toLowerCase())
        ) {
          out.push(clean);
        }
        if (out.length === 3) break;
      }
      return out;
    };

    let question = "";
    let correct = "";

    const depMatch = raw.match(/^(.{3,55}?)\s+depends on\s+(.+)$/i);
    const isMatch = raw.match(/^(.{3,45}?)\s+(?:is|are|means)\s+(.+)$/i);
    const whyMatch = raw.match(/^(.{5,65}?)\s+because\s+(.+)$/i);
    const actMatch = raw.match(/^(.{3,50}?)\s+(causes?|prevents?|requires?|returns?)\s+(.+)$/i);

    if (depMatch) {
      question = `Based on your note, what does ${cleanClause(depMatch[1]).toLowerCase()} depend on?`;
      correct = cleanClause(depMatch[2]);
    } else if (whyMatch) {
      question = `According to your note, why does ${cleanClause(whyMatch[1]).toLowerCase()}?`;
      correct = cleanClause(whyMatch[2]);
    } else if (actMatch) {
      question = `In your notes on ${videoTitle}, what does ${cleanClause(actMatch[1])} ${actMatch[2].toLowerCase().replace(/s$/, "")}?`;
      correct = cleanClause(actMatch[3]);
    } else if (isMatch) {
      question = `Which statement best matches your note on "${cleanClause(isMatch[1])}"?`;
      correct = cleanClause(isMatch[2]);
    } else {
      const tokens = tokenize(raw);
      const targetWord = tokens.sort((a, b) => b.length - a.length)[0];
      if (targetWord && targetWord.length >= 4) {
        const masked = raw.replace(new RegExp(`\\b${targetWord}\\b`, "i"), "_____");
        question = `Fill in the missing term from your note: "${masked}"`;
        correct = targetWord;
      } else {
        question = `Which takeaway did you capture at ${note.timestamp}?`;
        correct = cleanClause(raw.slice(0, 80));
      }
    }

    const distractors =
      correct.split(/\s+/).length === 1 && !depMatch && !whyMatch && !isMatch && !actMatch
        ? Array.from(
            new Set([
              ...usable
                .flatMap((n) => tokenize(n.text))
                .filter((w) => w.toLowerCase() !== correct.toLowerCase()),
              "constant",
              "scalar",
              "reference",
              "offset",
            ])
          ).slice(0, 3)
        : pickDistractors(correct);

    const rotated = rotateDeterministically([correct, ...distractors], idx + note.seconds);

    return {
      id: `nq_${note.id}`,
      question,
      options: rotated.items,
      correctIndex: rotated.correctIndex,
      explanation: `From your saved note at ${note.timestamp}${
        note.conceptLabel ? ` (${note.conceptLabel})` : ""
      }: "${raw}"`,
      noteTimestamp: note.timestamp,
      hintSeconds: note.seconds,
      conceptLabel: note.conceptLabel,
    };
  });
}
