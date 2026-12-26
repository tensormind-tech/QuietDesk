export type TutorModeId = "guide" | "eli5" | "steps" | "quiz" | "debug";

export interface TutorModeConfig {
  id: TutorModeId;
  label: string;
  shortLabel: string;
  badgeLabel: string;
  hint: string;
  placeholder: string;
  quickPrompts: string[];
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

export const TUTOR_MODES: TutorModeConfig[] = [
  {
    id: "guide",
    label: "Socratic Guide",
    shortLabel: "Guide",
    badgeLabel: "Socratic Guide",
    hint: "Doo gives a crisp hint and guides you with 1 thinking question instead of spoiling the answer.",
    placeholder: "What are you trying to figure out? Doo will guide you…",
    quickPrompts: [
      "Give me a hint here",
      "Help me reason through this",
      "What prerequisite am I missing?",
    ],
    accentBg: "bg-[#FCE8BE]",
    accentText: "text-[#47310B]",
    accentBorder: "border-[#DF9E32]/60",
  },
  {
    id: "eli5",
    label: "Explain Simply",
    shortLabel: "Simple",
    badgeLabel: "Explain Simply",
    hint: "Plain English, an everyday analogy first, then connected cleanly to the real concept.",
    placeholder: "What feels confusing? Doo will make it click simply…",
    quickPrompts: [
      "Explain with an analogy",
      "Why does this even matter?",
      "One-sentence intuition",
    ],
    accentBg: "bg-[#DCF2EB]",
    accentText: "text-[#156950]",
    accentBorder: "border-[#56B89A]/60",
  },
  {
    id: "steps",
    label: "Step-by-Step",
    shortLabel: "Steps",
    badgeLabel: "Step-by-Step",
    hint: "Clean numbered derivation or walkthrough showing the why behind every step.",
    placeholder: "Ask for a numbered walkthrough of this part…",
    quickPrompts: [
      "Break this into steps",
      "Walk through an example",
      "Show the formula/code flow",
    ],
    accentBg: "bg-[#E2EEFC]",
    accentText: "text-[#1D4E89]",
    accentBorder: "border-[#6AA2E8]/60",
  },
  {
    id: "quiz",
    label: "Quiz Me",
    shortLabel: "Quiz Me",
    badgeLabel: "Tutor Quiz",
    hint: "Doo asks 1 sharp conceptual question to test if this moment actually stuck.",
    placeholder: "Topic to quiz on, or reply A/B/C/D to Doo's question…",
    quickPrompts: [
      "Quiz me on this moment",
      "Give me a tricky edge-case",
      "Check my answer below",
    ],
    accentBg: "bg-[#EFE8FD]",
    accentText: "text-[#4C2A85]",
    accentBorder: "border-[#A78BFA]/60",
  },
  {
    id: "debug",
    label: "Fix Mistake",
    shortLabel: "Debug",
    badgeLabel: "Mistake Fixer",
    hint: "Paste your attempt or error — Doo spots what went wrong, why, and the clean fix.",
    placeholder: "Paste your code, answer, or misconception to debug…",
    quickPrompts: [
      "What's the common trap here?",
      "Why did I get this wrong?",
      "Spot the bug in my logic",
    ],
    accentBg: "bg-[#FEECEC]",
    accentText: "text-[#8B1E24]",
    accentBorder: "border-[#F08C90]/60",
  },
];

export function getTutorMode(id: TutorModeId): TutorModeConfig {
  return TUTOR_MODES.find((m) => m.id === id) || TUTOR_MODES[0];
}
