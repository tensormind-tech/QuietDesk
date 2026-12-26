import type { SkillLevel } from "./firebase";
import { getCourseByVideoId, getSeriesByTrack, type CourseSeriesMeta } from "./catalog";

export interface RoadmapStep {
  id: string;
  videoId: string;
  track: string;
  title: string;
  why: string;
  estMinutes: number;
  xp: number;
  phase: string;
}

export interface RoadmapBlueprint {
  id: string;
  label: string;
  tagline: string;
  keywords: string[];
  recommendedSeriesTrack?: string;
  beginnerSkipIds?: string[];
  advancedSkipIds?: string[];
  steps: RoadmapStep[];
}

export interface SavedRoadmap {
  goalText: string;
  level: SkillLevel;
  dailyMinutes: number;
  blueprintId: string;
  completedStepIds: string[];
  updatedAt: string;
}

export interface ActiveRoadmapPlan {
  saved: SavedRoadmap;
  blueprint: RoadmapBlueprint;
  steps: RoadmapStep[];
  recommendedSeries?: CourseSeriesMeta;
  totalMinutes: number;
  estimatedDays: number;
  completedCount: number;
  nextStepIdx: number;
  totalXpEarned: number;
  totalXpPossible: number;
}

const STORAGE_KEY = "quietdesk-roadmap-v1";

export const ROADMAP_BLUEPRINTS: RoadmapBlueprint[] = [
  {
    id: "python-mastery",
    label: "Python & Automation",
    tagline: "Go from first variable to clean OOP, testing, decorators, and real scripts.",
    keywords: ["python", "py", "script", "automation", "flask", "django", "backend", "coding", "code", "beginner", "program"],
    recommendedSeriesTrack: "cs50p",
    advancedSkipIds: ["py-s0"],
    steps: [
      {
        id: "py-s0",
        videoId: "kqtD5dpn9C8",
        track: "python",
        title: "Python 1-Hour Ignition",
        why: "Fast syntax warm-up so you start reading and writing code immediately.",
        estMinutes: 60,
        xp: 50,
        phase: "Launch",
      },
      {
        id: "py-s1",
        videoId: "JP7ITIXGpHk",
        track: "cs50p",
        title: "CS50P W0 · Functions & Variables",
        why: "Build rock-solid habits around types, parameters, and return values.",
        estMinutes: 90,
        xp: 60,
        phase: "Foundations",
      },
      {
        id: "py-s2",
        videoId: "-7xg8pGcP6w",
        track: "cs50p",
        title: "CS50P W2 · Loops & Collections",
        why: "Master iteration, lists, and dictionaries — the backbone of every script.",
        estMinutes: 80,
        xp: 60,
        phase: "Foundations",
      },
      {
        id: "py-s3",
        videoId: "LW7g1169v7w",
        track: "cs50p",
        title: "CS50P W3 · Exceptions",
        why: "Write resilient code that handles bad input gracefully instead of crashing.",
        estMinutes: 55,
        xp: 60,
        phase: "Core Skills",
      },
      {
        id: "py-s4",
        videoId: "tIrcxwLqzjQ",
        track: "cs50p",
        title: "CS50P W5 · Unit Tests",
        why: "Level up from hobbyist to engineer by testing logic with pytest.",
        estMinutes: 65,
        xp: 70,
        phase: "Core Skills",
      },
      {
        id: "py-s5",
        videoId: "swU3c34d2NQ",
        track: "python",
        title: "Closures & First-Class Functions",
        why: "Unlock Python's functional magic with our interactive Concept Map & Quiz.",
        estMinutes: 25,
        xp: 80,
        phase: "Mastery",
      },
      {
        id: "py-s6",
        videoId: "e4fwY9ZsxPw",
        track: "cs50p",
        title: "CS50P W8 · Object-Oriented Design",
        why: "Structure larger projects cleanly with classes, properties, and inheritance.",
        estMinutes: 95,
        xp: 90,
        phase: "Mastery",
      },
    ],
  },
  {
    id: "ai-ml",
    label: "AI & Machine Learning",
    tagline: "Understand neural nets, gradient descent, search, and transformers from first principles.",
    keywords: ["ai", "ml", "machine learning", "neural", "deep learning", "llm", "gpt", "chatgpt", "transformer", "data science", "artificial intelligence"],
    recommendedSeriesTrack: "cs50ai",
    advancedSkipIds: ["ai-s0"],
    steps: [
      {
        id: "ai-s0",
        videoId: "fNk_zzaMoSs",
        track: "calculus",
        title: "Vectors Intuition",
        why: "Every AI model speaks vectors — build visual intuition before equations.",
        estMinutes: 12,
        xp: 50,
        phase: "Math Prep",
      },
      {
        id: "ai-s1",
        videoId: "aircAruvnKk",
        track: "python",
        title: "But What Is a Neural Network?",
        why: "See layers, weights, biases, and activations click visually in 20 min.",
        estMinutes: 22,
        xp: 60,
        phase: "Core Intuition",
      },
      {
        id: "ai-s2",
        videoId: "IHZwWFHWa-w",
        track: "python",
        title: "Gradient Descent Explained",
        why: "Learn how networks actually improve step-by-step on cost surfaces.",
        estMinutes: 22,
        xp: 65,
        phase: "Core Intuition",
      },
      {
        id: "ai-s3",
        videoId: "WbzNRTTrX0g",
        track: "cs50ai",
        title: "CS50AI W0 · Search & Minimax",
        why: "Classical intelligent agents: BFS, DFS, A*, and game-playing trees.",
        estMinutes: 100,
        xp: 75,
        phase: "Harvard CS50AI",
      },
      {
        id: "ai-s4",
        videoId: "-g0iJjnO2_w",
        track: "cs50ai",
        title: "CS50AI W4 · Machine Learning",
        why: "Supervised learning, overfitting, k-NN, SVMs, and reinforcement learning.",
        estMinutes: 95,
        xp: 80,
        phase: "Harvard CS50AI",
      },
      {
        id: "ai-s5",
        videoId: "QAZc9xsQNjQ",
        track: "cs50ai",
        title: "CS50AI W6 · Language & Transformers",
        why: "Bridge classical NLP straight into attention and modern LLMs.",
        estMinutes: 95,
        xp: 90,
        phase: "Modern LLMs",
      },
      {
        id: "ai-s6",
        videoId: "kCc8FmEb1nY",
        track: "python",
        title: "Build GPT From Scratch",
        why: "Capstone mastery — implement a real transformer in code with Andrej Karpathy.",
        estMinutes: 115,
        xp: 120,
        phase: "Capstone",
      },
    ],
  },
  {
    id: "cybersecurity",
    label: "Cybersecurity & Privacy",
    tagline: "Defend accounts, data, systems, and web apps with Harvard CS50 Cybersecurity.",
    keywords: ["cyber", "security", "hack", "hacking", "ethical", "privacy", "crypto", "encryption", "password", "network", "pentest", "infosec", "xss", "sql injection"],
    recommendedSeriesTrack: "cs50cyber",
    steps: [
      {
        id: "cy-s0",
        videoId: "fJYdAN4Vh5c",
        track: "cs50cyber",
        title: "W0 · Securing Accounts",
        why: "Passwords, brute force, phishing, passkeys, and multi-factor defense.",
        estMinutes: 75,
        xp: 60,
        phase: "Defense Basics",
      },
      {
        id: "cy-s1",
        videoId: "X3DVaMnl5n8",
        track: "cs50cyber",
        title: "W1 · Securing Data & Crypto",
        why: "Hashing, salting, symmetric/asymmetric encryption, TLS, and signatures.",
        estMinutes: 85,
        xp: 70,
        phase: "Cryptography",
      },
      {
        id: "cy-s2",
        videoId: "9phdZjF8qOk",
        track: "cs50cyber",
        title: "W2 · Securing Systems",
        why: "Firewalls, malware, DoS attacks, VPNs, and OS hardening fundamentals.",
        estMinutes: 85,
        xp: 75,
        phase: "Infrastructure",
      },
      {
        id: "cy-s3",
        videoId: "5rsKrTh3fAo",
        track: "cs50cyber",
        title: "W3 · Securing Software",
        why: "Spot SQL injection, XSS, CSRF, and buffer overflows before attackers do.",
        estMinutes: 85,
        xp: 85,
        phase: "AppSec",
      },
      {
        id: "cy-s4",
        videoId: "6IeqJtudKnk",
        track: "cs50cyber",
        title: "W4 · Preserving Privacy",
        why: "Cookies, browser fingerprinting, anonymity networks, and trade-offs.",
        estMinutes: 80,
        xp: 90,
        phase: "Capstone",
      },
    ],
  },
  {
    id: "cs-foundations",
    label: "Full-Stack CS (CS50x)",
    tagline: "Build deep computer science foundations from C memory all the way to Flask web apps.",
    keywords: ["cs50", "computer science", "cs", "harvard", "foundation", "c programming", "memory", "pointers", "sql", "complete", "everything"],
    recommendedSeriesTrack: "cs50",
    advancedSkipIds: ["cs-s0"],
    steps: [
      {
        id: "cs-s0",
        videoId: "2WtPyqwTLKM",
        track: "cs50",
        title: "W0 · Scratch & Problem Solving",
        why: "Binary, ASCII, abstraction, and computational thinking made visual.",
        estMinutes: 95,
        xp: 50,
        phase: "Start Here",
      },
      {
        id: "cs-s1",
        videoId: "89cbCbWrM4U",
        track: "cs50",
        title: "W1 · C Foundations",
        why: "Compilers, loops, types, and understanding how code talks to hardware.",
        estMinutes: 105,
        xp: 60,
        phase: "Low-Level",
      },
      {
        id: "cs-s2",
        videoId: "iCx3zwK8Ms8",
        track: "cs50",
        title: "W3 · Algorithms",
        why: "Big-O notation, binary search, sorting, and recursion intuition.",
        estMinutes: 105,
        xp: 75,
        phase: "Thinking Fast",
      },
      {
        id: "cs-s3",
        videoId: "kcRdFGbzR1I",
        track: "cs50",
        title: "W4 · Memory & Pointers",
        why: "Demystify RAM, pointers, stack vs heap, and manual allocation.",
        estMinutes: 105,
        xp: 85,
        phase: "Deep Dive",
      },
      {
        id: "cs-s4",
        videoId: "0eNc5lJfZFM",
        track: "cs50",
        title: "W6 · Python Leap",
        why: "Appreciate high-level productivity after mastering C underneath.",
        estMinutes: 95,
        xp: 75,
        phase: "Modern Stack",
      },
      {
        id: "cs-s5",
        videoId: "ZA25WHO62ZA",
        track: "cs50",
        title: "W7 · SQL & Databases",
        why: "Relational schemas, joins, indexing, and safe parameterized queries.",
        estMinutes: 100,
        xp: 80,
        phase: "Modern Stack",
      },
      {
        id: "cs-s6",
        videoId: "1r-dFbPQ7Z8",
        track: "cs50",
        title: "W9 · Flask Full-Stack",
        why: "Ship dynamic web apps connecting routes, templates, sessions, and SQL.",
        estMinutes: 110,
        xp: 100,
        phase: "Ship It",
      },
    ],
  },
  {
    id: "dsa-interviews",
    label: "DSA & Coding Interviews",
    tagline: "Crack technical interviews by mastering complexity, hash maps, graphs, and DP.",
    keywords: ["dsa", "algorithm", "data structure", "interview", "leetcode", "coding interview", "faang", "big-o", "dynamic programming", "graph", "tree", "placement"],
    recommendedSeriesTrack: "cs50",
    steps: [
      {
        id: "ds-s0",
        videoId: "iCx3zwK8Ms8",
        track: "cs50",
        title: "CS50x W3 · Algorithms & Big-O",
        why: "Crystal-clear mental models for binary search, sorting, and recursion.",
        estMinutes: 105,
        xp: 60,
        phase: "Foundations",
      },
      {
        id: "ds-s1",
        videoId: "KLlXCFG5TnA",
        track: "dsa",
        title: "Two Sum · Hash Map Pattern",
        why: "Master the #1 interview trick: turning O(n²) loops into O(n) lookups.",
        estMinutes: 15,
        xp: 65,
        phase: "Core Patterns",
      },
      {
        id: "ds-s2",
        videoId: "aV8LlSmd1E8",
        track: "cs50",
        title: "CS50x W5 · Data Structures",
        why: "Linked lists, hash tables, tries, stacks, and trees under the hood.",
        estMinutes: 110,
        xp: 80,
        phase: "Core Structures",
      },
      {
        id: "ds-s3",
        videoId: "tWVWeAqZ0WU",
        track: "dsa",
        title: "Graph Algorithms",
        why: "BFS, DFS, shortest paths, and islands — staples of real interviews.",
        estMinutes: 120,
        xp: 90,
        phase: "Interview Heavy",
      },
      {
        id: "ds-s4",
        videoId: "oBt53YbR9Kk",
        track: "dsa",
        title: "Dynamic Programming Mastery",
        why: "Stop fearing DP — learn memoization & tabulation systematically.",
        estMinutes: 120,
        xp: 120,
        phase: "Final Boss",
      },
    ],
  },
  {
    id: "webdev-fullstack",
    label: "Modern Web Development",
    tagline: "Design, script, and ship responsive web apps with HTML, CSS, JS, React & Flask.",
    keywords: ["web", "frontend", "html", "css", "javascript", "js", "react", "nextjs", "website", "ui", "full stack", "fullstack", "app"],
    recommendedSeriesTrack: "cs50",
    advancedSkipIds: ["wb-s0"],
    steps: [
      {
        id: "wb-s0",
        videoId: "G3e-cpL7ofc",
        track: "webdev",
        title: "HTML & CSS Beginner to Pro",
        why: "Semantic markup, Flexbox, Grid, and responsive layouts cleanly.",
        estMinutes: 120,
        xp: 60,
        phase: "Layout",
      },
      {
        id: "wb-s1",
        videoId: "xiWUL3M9D8c",
        track: "cs50",
        title: "CS50x W8 · Web & HTTP Basics",
        why: "Understand browsers, HTTP requests, CSS, and interactive DOM scripting.",
        estMinutes: 110,
        xp: 70,
        phase: "Internet Core",
      },
      {
        id: "wb-s2",
        videoId: "PkZNo7MFNFg",
        track: "webdev",
        title: "JavaScript Core Language",
        why: "Functions, arrays, objects, destructuring, and modern ES6+ patterns.",
        estMinutes: 95,
        xp: 75,
        phase: "Interactivity",
      },
      {
        id: "wb-s3",
        videoId: "SqcY0GlETPk",
        track: "webdev",
        title: "React Components & State",
        why: "Build fast interactive UIs with our built-in React Concept Map & Quiz.",
        estMinutes: 75,
        xp: 85,
        phase: "Frameworks",
      },
      {
        id: "wb-s4",
        videoId: "1r-dFbPQ7Z8",
        track: "cs50",
        title: "CS50x W9 · Full-Stack Flask",
        why: "Connect a real backend database, sessions, and APIs to your frontend.",
        estMinutes: 110,
        xp: 100,
        phase: "Full-Stack",
      },
    ],
  },
  {
    id: "math-physics",
    label: "Math & Physics Intuition",
    tagline: "Visual, unforgettable mastery of calculus, linear algebra, Fourier, and mechanics.",
    keywords: ["math", "maths", "calculus", "linear algebra", "vector", "physics", "mechanics", "exam", "derivative", "integral", "fourier", "eigen"],
    steps: [
      {
        id: "mp-s0",
        videoId: "WUvTyaaNkzM",
        track: "calculus",
        title: "The Essence of Calculus",
        why: "Turn derivatives & integrals into vivid geometry — includes free Quiz!",
        estMinutes: 20,
        xp: 60,
        phase: "Calculus",
      },
      {
        id: "mp-s1",
        videoId: "YG15m2VwSjA",
        track: "calculus",
        title: "Chain Rule & Product Rule",
        why: "See nested rates of change visually instead of memorizing formulas.",
        estMinutes: 20,
        xp: 60,
        phase: "Calculus",
      },
      {
        id: "mp-s2",
        videoId: "fNk_zzaMoSs",
        track: "calculus",
        title: "Vectors & Linear Combinations",
        why: "The foundation for physics, graphics, and machine learning.",
        estMinutes: 12,
        xp: 60,
        phase: "Linear Algebra",
      },
      {
        id: "mp-s3",
        videoId: "PFDu9oVAE-g",
        track: "calculus",
        title: "Eigenvectors & Eigenvalues",
        why: "Finally see what stays on its own axis when space transforms.",
        estMinutes: 20,
        xp: 75,
        phase: "Linear Algebra",
      },
      {
        id: "mp-s4",
        videoId: "spUNpyF58BY",
        track: "calculus",
        title: "The Fourier Transform",
        why: "Unmix any wave into pure frequencies — one of math's greatest ideas.",
        estMinutes: 22,
        xp: 85,
        phase: "Signals",
      },
      {
        id: "mp-s5",
        videoId: "kKKM8Y-u7ds",
        track: "calculus",
        title: "Newton's Laws Visualized",
        why: "Tie calculus and vectors right back to real-world forces and motion.",
        estMinutes: 14,
        xp: 70,
        phase: "Physics",
      },
    ],
  },
];

export function matchBlueprintForGoal(goalText: string): RoadmapBlueprint {
  const q = goalText.trim().toLowerCase();
  if (!q) return ROADMAP_BLUEPRINTS[0];

  let best = ROADMAP_BLUEPRINTS[0];
  let bestScore = -1;
  for (const bp of ROADMAP_BLUEPRINTS) {
    let score = 0;
    for (const kw of bp.keywords) {
      if (q.includes(kw)) score += kw.includes(" ") ? 3 : 2;
    }
    if (bp.label.toLowerCase().includes(q)) score += 4;
    if (score > bestScore) {
      bestScore = score;
      best = bp;
    }
  }
  return best;
}

export function readSavedRoadmap(): SavedRoadmap | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedRoadmap) : null;
  } catch {
    return null;
  }
}

export function writeSavedRoadmap(roadmap: SavedRoadmap): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(roadmap));
  } catch {}
}

export function createRoadmap(
  goalText: string,
  level: SkillLevel,
  dailyMinutes: number,
  explicitBlueprintId?: string
): SavedRoadmap {
  const bp =
    ROADMAP_BLUEPRINTS.find((b) => b.id === explicitBlueprintId) ??
    matchBlueprintForGoal(goalText);
  const existing = readSavedRoadmap();
  const keptCompleted =
    existing && existing.blueprintId === bp.id ? existing.completedStepIds : [];

  const next: SavedRoadmap = {
    goalText: goalText.trim() || bp.label,
    level,
    dailyMinutes: Math.max(15, Math.min(120, dailyMinutes || 30)),
    blueprintId: bp.id,
    completedStepIds: keptCompleted,
    updatedAt: new Date().toISOString(),
  };
  writeSavedRoadmap(next);
  return next;
}

export function toggleRoadmapStepComplete(stepId: string): SavedRoadmap | null {
  const cur = readSavedRoadmap();
  if (!cur) return null;
  const exists = cur.completedStepIds.includes(stepId);
  const nextIds = exists
    ? cur.completedStepIds.filter((id) => id !== stepId)
    : [...cur.completedStepIds, stepId];
  const next: SavedRoadmap = {
    ...cur,
    completedStepIds: nextIds,
    updatedAt: new Date().toISOString(),
  };
  writeSavedRoadmap(next);
  return next;
}

export function hydrateRoadmapPlan(saved: SavedRoadmap): ActiveRoadmapPlan {
  const blueprint =
    ROADMAP_BLUEPRINTS.find((b) => b.id === saved.blueprintId) ?? ROADMAP_BLUEPRINTS[0];
  const skipSet = new Set(
    saved.level === "advanced" ? blueprint.advancedSkipIds ?? [] : []
  );
  const steps = blueprint.steps.filter((s) => !skipSet.has(s.id));

  // Verify every step links to a real catalog item if present
  const validSteps = steps.map((s) => {
    const course = getCourseByVideoId(s.videoId);
    return course ? { ...s, track: course.track } : s;
  });

  const doneSet = new Set(saved.completedStepIds);
  const completedCount = validSteps.filter((s) => doneSet.has(s.id)).length;
  const firstOpen = validSteps.findIndex((s) => !doneSet.has(s.id));
  const nextStepIdx = firstOpen === -1 ? validSteps.length : firstOpen;

  const totalMinutes = validSteps.reduce((sum, s) => sum + s.estMinutes, 0);
  const estimatedDays = Math.max(1, Math.ceil(totalMinutes / Math.max(15, saved.dailyMinutes)));
  const totalXpEarned = validSteps
    .filter((s) => doneSet.has(s.id))
    .reduce((sum, s) => sum + s.xp, 0);
  const totalXpPossible = validSteps.reduce((sum, s) => sum + s.xp, 0);

  return {
    saved,
    blueprint,
    steps: validSteps,
    recommendedSeries: getSeriesByTrack(blueprint.recommendedSeriesTrack),
    totalMinutes,
    estimatedDays,
    completedCount,
    nextStepIdx,
    totalXpEarned,
    totalXpPossible,
  };
}
