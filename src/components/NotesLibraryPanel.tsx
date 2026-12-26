"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Clock,
  HelpCircle,
  Layers,
  Link2,
  Loader2,
  RotateCw,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { StudyMascot } from "./StudyMascot";
import { TurnstileWidget, type TurnstileHandle } from "./TurnstileWidget";
import { useAuth } from "./AuthProvider";
import type { LessonConceptGraph } from "@/data/conceptGraphs";
import {
  createRevisionCardFromNote,
  detectConceptForNote,
  generateLocalQuizFromNotes,
  gradeRevisionCard,
  groupNotesByConcept,
  saveAllRevisionCards,
  type NoteQuizQuestion,
  type RevisionCard,
  type StudyNote,
} from "@/lib/notesIntelligence";

type NotesView = "library" | "cards" | "quiz";

export function NotesLibraryPanel({
  videoId,
  videoTitle,
  videoChannel,
  notes,
  noteInput,
  currentTimestampLabel,
  currentSeconds,
  conceptGraph,
  revisionCards,
  darkMode = false,
  transcriptContext = "",
  onNoteInputChange,
  onAddNote,
  onDeleteNote,
  onAttachConcept,
  onDismissConceptSuggestion,
  onRevisionCardsChange,
  onSeekTo,
  onAskAboutConcept,
  onToast,
}: {
  videoId: string;
  videoTitle: string;
  videoChannel: string;
  notes: StudyNote[];
  noteInput: string;
  currentTimestampLabel: string;
  currentSeconds: number;
  conceptGraph: LessonConceptGraph;
  revisionCards: RevisionCard[];
  darkMode?: boolean;
  transcriptContext?: string;
  onNoteInputChange: (val: string) => void;
  onAddNote: (e: React.FormEvent) => void;
  onDeleteNote: (id: string) => void;
  onAttachConcept: (noteId: string, conceptId: string, conceptLabel: string) => void;
  onDismissConceptSuggestion: (noteId: string, conceptId: string) => void;
  onRevisionCardsChange: (next: RevisionCard[]) => void;
  onSeekTo: (seconds: number) => void;
  onAskAboutConcept: (promptText: string) => void;
  onToast: (msg: string) => void;
}) {
  const { user } = useAuth();
  const [view, setView] = useState<NotesView>("library");
  const [selectedConcept, setSelectedConcept] = useState<string>("__all__");

  // Revision Card deck state
  const [deckScope, setDeckScope] = useState<"lesson" | "all">("lesson");
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Note-to-Quiz state
  const [quizQuestions, setQuizQuestions] = useState<NoteQuizQuestion[]>([]);
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [quizScore, setQuizScore] = useState(0);
  const [quizDone, setQuizDone] = useState(false);
  const [quizIsAi, setQuizIsAi] = useState(false);
  const [aiQuizLoading, setAiQuizLoading] = useState(false);
  const [aiQuizError, setAiQuizError] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<TurnstileHandle | null>(null);
  const requiresTurnstile = Boolean(process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY);
  const endpointUrl = process.env.NEXT_PUBLIC_ASK_API_URL || "/api/ask";

  // Live concept preview while typing a new note
  const liveSuggestion = useMemo(() => {
    if (noteInput.trim().length < 8) return null;
    return detectConceptForNote(noteInput, conceptGraph, videoTitle);
  }, [noteInput, conceptGraph, videoTitle]);

  // Suggestions for existing unattached notes
  const noteSuggestions = useMemo(() => {
    const map = new Map<string, ReturnType<typeof detectConceptForNote>>();
    for (const note of notes) {
      if (note.conceptId) continue;
      const suggestion = detectConceptForNote(note.text, conceptGraph, videoTitle);
      if (suggestion && suggestion.conceptId !== note.dismissedConceptId) {
        map.set(note.id, suggestion);
      }
    }
    return map;
  }, [notes, conceptGraph, videoTitle]);

  const conceptGroups = useMemo(() => groupNotesByConcept(notes), [notes]);
  const linkedCount = notes.filter((n) => Boolean(n.conceptId)).length;

  const filteredNotes = useMemo(() => {
    if (selectedConcept === "__all__") return notes;
    if (selectedConcept === "__general__") return notes.filter((n) => !n.conceptId);
    return notes.filter((n) => n.conceptId === selectedConcept);
  }, [notes, selectedConcept]);

  // Cards scoped to current lesson or entire personal knowledge library
  const scopedCards = useMemo(
    () =>
      deckScope === "lesson"
        ? revisionCards.filter((c) => c.videoId === videoId)
        : revisionCards,
    [revisionCards, deckScope, videoId]
  );
  const dueCards = useMemo(
    () => scopedCards.filter((c) => c.nextReviewAt <= Date.now() || c.status !== "mastered"),
    [scopedCards]
  );
  const masteredCount = scopedCards.filter((c) => c.status === "mastered").length;
  const lessonCardNoteIds = useMemo(
    () => new Set(revisionCards.filter((c) => c.videoId === videoId).map((c) => c.noteId)),
    [revisionCards, videoId]
  );

  const activeDeck = dueCards.length > 0 ? dueCards : scopedCards;
  const safeCardIdx = activeDeck.length > 0 ? cardIdx % activeDeck.length : 0;
  const activeCard = activeDeck[safeCardIdx] || null;

  const handleMakeAllCards = () => {
    if (notes.length === 0) return;
    const existingIds = new Set(revisionCards.map((c) => c.noteId));
    const added = notes
      .filter((n) => !existingIds.has(n.id))
      .map((n) => createRevisionCardFromNote(n, videoId, videoTitle));
    if (added.length === 0) {
      setView("cards");
      onToast("All notes from this lesson are already revision cards!");
      return;
    }
    const next = [...revisionCards, ...added];
    saveAllRevisionCards(next);
    onRevisionCardsChange(next);
    setCardIdx(0);
    setFlipped(false);
    setView("cards");
    onToast(`Created ${added.length} revision card${added.length === 1 ? "" : "s"}!`);
  };

  const handleToggleSingleCard = (note: StudyNote) => {
    const existing = revisionCards.find((c) => c.noteId === note.id);
    if (existing) {
      setDeckScope("lesson");
      setView("cards");
      return;
    }
    const card = createRevisionCardFromNote(note, videoId, videoTitle);
    const next = [...revisionCards, card];
    saveAllRevisionCards(next);
    onRevisionCardsChange(next);
    onToast(`Saved "${card.conceptLabel}" to Revision Cards`);
  };

  const handleGradeCard = (rating: "again" | "good" | "mastered") => {
    if (!activeCard) return;
    const next = gradeRevisionCard(revisionCards, activeCard.id, rating);
    onRevisionCardsChange(next);
    setFlipped(false);
    if (rating === "mastered") {
      onToast("Mastered! We'll bring it back in 4 days.");
    } else if (rating === "good") {
      onToast("Nice recall! Scheduled for tomorrow.");
    } else {
      onToast("Kept in your active deck — try again shortly.");
    }
    setCardIdx((prev) => prev + (rating === "again" ? 1 : 0));
  };

  const handleDeleteCard = (cardId: string) => {
    const next = revisionCards.filter((c) => c.id !== cardId);
    saveAllRevisionCards(next);
    onRevisionCardsChange(next);
    setFlipped(false);
    setCardIdx(0);
  };

  const handleStartNoteQuiz = () => {
    const generated = generateLocalQuizFromNotes(notes, videoTitle);
    if (generated.length === 0) {
      onToast("Write at least 1 meaningful note first (10+ characters).");
      return;
    }
    setQuizQuestions(generated);
    setQuizIdx(0);
    setSelectedOpt(null);
    setQuizScore(0);
    setQuizDone(false);
    setQuizIsAi(false);
    setAiQuizError(null);
    setView("quiz");
  };

  const handleDeepenQuizWithAi = async () => {
    if (!user || aiQuizLoading || notes.length === 0) return;
    if (requiresTurnstile && !turnstileToken) {
      setAiQuizError("Complete the Cloudflare check below first.");
      return;
    }
    setAiQuizError(null);
    setAiQuizLoading(true);
    try {
      const idToken = await user.getIdToken();
      const notesSummary = notes
        .map(
          (n) =>
            `[${n.timestamp}]${n.conceptLabel ? ` (${n.conceptLabel})` : ""} ${n.text}`
        )
        .join("\n")
        .slice(0, 1450);

      const res = await fetch(endpointUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          mode: "quiz",
          source: "notes",
          videoId,
          videoTitle,
          videoChannel,
          timestamp: currentTimestampLabel,
          currentSeconds: Math.floor(currentSeconds),
          transcriptContext,
          notesSummary,
          turnstileToken,
        }),
      });
      const data = (await res.json()) as {
        quiz?: {
          question: string;
          options: string[];
          correctIndex: number;
          explanation: string;
          hintSeconds: number;
        }[];
        error?: string;
      };
      if (!res.ok || !Array.isArray(data.quiz) || data.quiz.length === 0) {
        throw new Error(data.error || "Could not generate AI note quiz.");
      }
      setQuizQuestions(
        data.quiz.map((q, idx) => ({
          id: `ainq_${Date.now()}_${idx}`,
          question: q.question,
          options: q.options,
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          noteTimestamp: `${Math.floor((q.hintSeconds || 0) / 60)
            .toString()
            .padStart(2, "0")}:${Math.floor((q.hintSeconds || 0) % 60)
            .toString()
            .padStart(2, "0")}`,
          hintSeconds: q.hintSeconds || 0,
        }))
      );
      setQuizIdx(0);
      setSelectedOpt(null);
      setQuizScore(0);
      setQuizDone(false);
      setQuizIsAi(true);
      onToast("Upgraded to Groq AI note quiz!");
    } catch (err) {
      setAiQuizError(err instanceof Error ? err.message : "Could not reach AI quiz.");
    } finally {
      setAiQuizLoading(false);
      turnstileRef.current?.reset();
    }
  };

  const currentQ = quizQuestions[quizIdx] || null;
  const lessonCardsCount = revisionCards.filter((c) => c.videoId === videoId).length;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Sub-navigation bar: Library | Cards */}
      <div className="flex items-center justify-between gap-2 border-b border-black/[0.06] bg-[#FCFBF8] px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setView("library")}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              view === "library"
                ? "bg-[#FCE8BE] text-[#47310B]"
                : "text-[#636770] hover:bg-black/[0.04]"
            }`}
          >
            <Tag className="h-3 w-3" />
            Library ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setView("cards")}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
              view === "cards"
                ? "bg-[#DCF2EB] text-[#156950]"
                : "text-[#636770] hover:bg-black/[0.04]"
            }`}
          >
            <Layers className="h-3 w-3" />
            Cards ({lessonCardsCount})
          </button>
        </div>

        {notes.length > 0 && view === "library" && (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleStartNoteQuiz}
              title="Generate instant quiz questions from your saved notes"
              className="inline-flex items-center gap-1 rounded-full bg-[#E2EEFC] px-2.5 py-1 text-[10.5px] font-bold text-[#1D4E89] transition hover:bg-[#CFE2FA]"
            >
              <HelpCircle className="h-3 w-3" />
              Quiz
            </button>
            <button
              type="button"
              onClick={handleMakeAllCards}
              title="Convert saved notes into revision flashcards"
              className="inline-flex items-center gap-1 rounded-full bg-[#DCF2EB] px-2.5 py-1 text-[10.5px] font-bold text-[#156950] transition hover:bg-[#C6EAE0]"
            >
              <Layers className="h-3 w-3" />
              Cards
            </button>
          </div>
        )}
      </div>

      {/* VIEW 1: Personal Knowledge Library */}
      {view === "library" && (
        <div className="flex min-h-0 flex-1 flex-col p-3.5">
          {/* Concept Filter Strip (shows only once concepts are attached) */}
          {notes.length > 0 && linkedCount > 0 && (
            <div className="qd-slim-scroll mb-2.5 flex items-center gap-1 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedConcept("__all__")}
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                  selectedConcept === "__all__"
                    ? "bg-[#141517] text-white"
                    : "bg-[#F3EFE6] text-[#575B63] hover:bg-[#E7E1D5]"
                }`}
              >
                All ({notes.length})
              </button>
              {conceptGroups.map((grp) => (
                <button
                  key={grp.key}
                  type="button"
                  onClick={() => setSelectedConcept(grp.key)}
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                    selectedConcept === grp.key
                      ? "bg-[#FCE8BE] text-[#47310B]"
                      : "bg-[#F3EFE6] text-[#575B63] hover:bg-[#E7E1D5]"
                  }`}
                >
                  {grp.label} ({grp.notes.length})
                </button>
              ))}
            </div>
          )}

          {/* Notes List */}
          <div className="qd-slim-scroll flex-1 space-y-2.5 overflow-y-auto">
            {notes.length === 0 ? (
              <div className="flex flex-col items-center rounded-xl border border-dashed border-black/10 bg-[#FAF8F4] p-5 text-center text-xs text-[#6B6F78]">
                <StudyMascot pose="notes" size={102} className="mb-2" />
                <p className="font-bold text-[#141517]">
                  Build your personal knowledge library
                </p>
                <p className="mt-1 leading-relaxed">
                  Save notes as you watch. Doo auto-detects concepts, turns notes into{" "}
                  <strong>Revision Cards</strong>, and generates a <strong>1-click Quiz</strong>.
                </p>
              </div>
            ) : (
              filteredNotes.map((n) => {
                const suggestion = noteSuggestions.get(n.id);
                const hasCard = lessonCardNoteIds.has(n.id);
                return (
                  <div
                    key={n.id}
                    className="rounded-xl border border-black/[0.06] bg-[#FAF8F4] p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSeekTo(n.seconds)}
                            title={`Jump video to ${n.timestamp}`}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums transition hover:scale-105 ${
                              n.kind === "ai"
                                ? "bg-[#E2EEFC] text-[#1D4E89] hover:bg-[#CFE2FA]"
                                : "bg-[#FCE8BE] text-[#4E3710] hover:bg-[#F7DC9F]"
                            }`}
                          >
                            <Clock className="h-2.5 w-2.5" />
                            {n.timestamp}
                          </button>

                          {n.kind === "ai" && (
                            <span className="text-[10px] font-semibold text-[#3A78C9]">
                              Tutor note
                            </span>
                          )}

                          {n.conceptLabel && (
                            <button
                              type="button"
                              onClick={() =>
                                onAskAboutConcept(
                                  `Help me deepen my understanding of "${n.conceptLabel}". Here's my note: "${n.text}"`
                                )
                              }
                              title={`Ask Doo about ${n.conceptLabel}`}
                              className="inline-flex items-center gap-1 rounded-full bg-[#DCF2EB] px-2 py-0.5 text-[10px] font-bold text-[#156950] transition hover:bg-[#C6EAE0]"
                            >
                              <Link2 className="h-2.5 w-2.5" />
                              {n.conceptLabel}
                            </button>
                          )}
                        </div>

                        <p className="mt-1.5 text-xs leading-relaxed text-[#25282E]">
                          {n.text}
                        </p>

                        {/* Automatic Concept Detection Suggestion Chip */}
                        {!n.conceptId && suggestion && (
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 rounded-lg border border-[#E6C584]/60 bg-[#FDF6E6] px-2.5 py-1.5 text-[10.5px]">
                            <span className="min-w-0 font-medium text-[#4E3710]">
                              <Sparkles className="mr-1 inline h-3 w-3 text-[#C98216]" />
                              Link to <strong>{suggestion.conceptLabel}</strong>?
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onAttachConcept(
                                    n.id,
                                    suggestion.conceptId,
                                    suggestion.conceptLabel
                                  )
                                }
                                className="inline-flex items-center gap-0.5 rounded-full bg-[#141517] px-2 py-0.5 text-[10px] font-bold text-white transition hover:bg-[#2A2C31]"
                              >
                                <Check className="h-2.5 w-2.5" />
                                Attach
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onDismissConceptSuggestion(n.id, suggestion.conceptId)
                                }
                                aria-label="Dismiss concept suggestion"
                                className="rounded-full p-0.5 text-[#7A7E87] hover:bg-black/[0.06] hover:text-[#141517]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex shrink-0 flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleToggleSingleCard(n)}
                          title={
                            hasCard
                              ? "Open in Revision Cards"
                              : "Turn note into a Revision Card"
                          }
                          aria-label="Turn note into Revision Card"
                          className={`rounded p-1 transition ${
                            hasCard
                              ? "bg-[#DCF2EB] text-[#156950]"
                              : "text-[#7A7E87] hover:bg-[#DCF2EB] hover:text-[#156950]"
                          }`}
                        >
                          <Layers className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(n.id)}
                          aria-label="Delete note"
                          className="rounded p-1 text-[#888C95] transition hover:bg-black/[0.06] hover:text-red-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Note Composer + Live Concept Detection Preview */}
          <form
            onSubmit={onAddNote}
            className="mt-3 flex flex-col gap-2 border-t border-black/[0.06] pt-3"
          >
            {liveSuggestion && (
              <div className="flex items-center gap-1.5 rounded-lg bg-[#FDF6E6] px-2.5 py-1 text-[10.5px] font-medium text-[#5B4112]">
                <Sparkles className="h-3 w-3 shrink-0 text-[#C98216]" />
                <span className="truncate">
                  Concept detected: <strong>{liveSuggestion.conceptLabel}</strong> (
                  {liveSuggestion.confidence}% match)
                </span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#FCE8BE]/80 px-2.5 py-2 text-[11px] font-bold tabular-nums text-[#4E3710]"
                title="Auto-captured live video timestamp"
              >
                <Clock className="h-3 w-3" />
                {currentTimestampLabel}
              </span>
              <input
                type="text"
                value={noteInput}
                onChange={(e) => onNoteInputChange(e.target.value)}
                placeholder="Write a key takeaway…"
                aria-label="Note text"
                className="min-w-0 flex-1 rounded-xl border border-black/[0.09] bg-[#FAF8F4] px-3 py-2 text-xs focus:border-[#DF9E32] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!noteInput.trim()}
              className="rounded-xl bg-[#141517] py-2 text-xs font-semibold text-white transition hover:bg-[#2A2C31] disabled:opacity-45"
            >
              Save Note at {currentTimestampLabel}
            </button>
          </form>
        </div>
      )}

      {/* VIEW 2: Revision Cards (Spaced-Repetition Deck) */}
      {view === "cards" && (
        <div className="qd-slim-scroll flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-full bg-[#F3EFE6] p-0.5 text-[10.5px] font-bold">
              <button
                type="button"
                onClick={() => {
                  setDeckScope("lesson");
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`rounded-full px-2.5 py-1 transition ${
                  deckScope === "lesson"
                    ? "bg-white text-[#141517] shadow-2xs"
                    : "text-[#636770]"
                }`}
              >
                This lesson
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeckScope("all");
                  setCardIdx(0);
                  setFlipped(false);
                }}
                className={`rounded-full px-2.5 py-1 transition ${
                  deckScope === "all"
                    ? "bg-white text-[#141517] shadow-2xs"
                    : "text-[#636770]"
                }`}
              >
                All ({revisionCards.length})
              </button>
            </div>
            <span className="text-[10.5px] font-bold text-[#156950]">
              {masteredCount}/{scopedCards.length} mastered
            </span>
          </div>

          {scopedCards.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-black/10 bg-[#FAF8F4] p-6 text-center">
              <StudyMascot pose="study" size={92} />
              <p className="mt-2 text-[13.5px] font-bold text-[#141517]">
                No revision cards yet
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#636770]">
                Save notes in the Library, then convert them into spaced-repetition flashcards with one click.
              </p>
              {notes.length > 0 && (
                <button
                  type="button"
                  onClick={handleMakeAllCards}
                  className="mt-4 rounded-full bg-[#141517] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#2A2C31]"
                >
                  Convert {notes.length} note{notes.length === 1 ? "" : "s"} to Cards
                </button>
              )}
            </div>
          ) : activeCard ? (
            <div className="flex flex-1 flex-col gap-3">
              {/* Flip Card */}
              <button
                type="button"
                onClick={() => setFlipped((f) => !f)}
                className={`group flex min-h-[220px] flex-col justify-between rounded-2xl border p-5 text-left shadow-xs transition ${
                  flipped
                    ? "border-[#56B89A]/50 bg-[#DCF2EB]/40"
                    : "border-[#E6C584]/60 bg-[#FDF6E6]"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#4E3710]">
                    <Tag className="h-2.5 w-2.5" />
                    {activeCard.conceptLabel}
                  </span>
                  <span className="text-[10.5px] font-bold tabular-nums text-[#6B6F78]">
                    {safeCardIdx + 1} / {activeDeck.length}
                  </span>
                </div>

                <div className="my-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#8A6118]">
                    {flipped ? "Your saved insight" : "Recall prompt"}
                  </p>
                  <p className="mt-1.5 text-[15px] font-bold leading-snug text-[#141517]">
                    {flipped ? activeCard.back : activeCard.front}
                  </p>
                </div>

                <div className="flex w-full items-center justify-between text-[11px] font-semibold text-[#6B6F78]">
                  <span className="inline-flex items-center gap-1">
                    <RotateCw className="h-3 w-3" />
                    {flipped ? "Tap to see prompt" : "Tap to flip answer"}
                  </span>
                  <span className="tabular-nums">{activeCard.timestamp}</span>
                </div>
              </button>

              {/* Spaced-Repetition Rating Buttons */}
              {flipped ? (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleGradeCard("again")}
                    className="rounded-xl border border-red-200 bg-red-50 py-2 text-[11.5px] font-bold text-red-700 transition hover:bg-red-100"
                  >
                    Again
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGradeCard("good")}
                    className="rounded-xl border border-[#DF9E32]/50 bg-[#FCE8BE] py-2 text-[11.5px] font-bold text-[#47310B] transition hover:bg-[#F7DC9F]"
                  >
                    Good · 1d
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGradeCard("mastered")}
                    className="rounded-xl border border-emerald-200 bg-[#E7F4EA] py-2 text-[11.5px] font-bold text-[#1E6A31] transition hover:bg-[#D5ECDC]"
                  >
                    Mastered
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setFlipped(true)}
                  className="rounded-xl bg-[#141517] py-2.5 text-xs font-bold text-white transition hover:bg-[#2A2C31]"
                >
                  Reveal Answer
                </button>
              )}

              <div className="mt-auto flex items-center justify-between pt-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => onSeekTo(activeCard.seconds)}
                  className="inline-flex items-center gap-1 font-semibold text-[#3A78C9] hover:underline"
                >
                  <Clock className="h-3 w-3" />
                  Jump to {activeCard.timestamp}
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCard(activeCard.id)}
                  className="inline-flex items-center gap-1 font-semibold text-[#7A7E87] hover:text-red-600"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove card
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* VIEW 3: One-Click Note-to-Quiz */}
      {view === "quiz" && (
        <div className="qd-slim-scroll flex min-h-0 flex-1 flex-col overflow-y-auto p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setView("library")}
              className="inline-flex items-center gap-1 text-[11.5px] font-bold text-[#555961] hover:text-[#141517]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Notes Library
            </button>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#E2EEFC] px-2.5 py-0.5 text-[10px] font-bold text-[#1D4E89]">
              <Sparkles className="h-2.5 w-2.5" />
              {quizIsAi ? "AI Note Quiz" : "Instant Note Quiz"}
            </span>
          </div>

          {quizDone ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-[#E6C584]/50 bg-[#FDF6E6] p-6 text-center">
              <StudyMascot
                pose={quizScore === quizQuestions.length ? "trophy" : "eureka"}
                size={108}
              />
              <h3 className="mt-2 text-[18px] font-extrabold text-[#141517]">
                {quizScore} / {quizQuestions.length} correct!
              </h3>
              <p className="mt-1 text-xs text-[#57492E]">
                {quizScore === quizQuestions.length
                  ? "Your notes actually stuck — awesome recall!"
                  : "Re-read the missed notes or turn them into Revision Cards."}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleStartNoteQuiz}
                  className="rounded-full bg-[#141517] px-4 py-2 text-xs font-bold text-white"
                >
                  Retry Quiz
                </button>
                <button
                  type="button"
                  onClick={handleMakeAllCards}
                  className="rounded-full border border-black/[0.12] bg-white px-4 py-2 text-xs font-bold text-[#141517]"
                >
                  Review as Cards
                </button>
              </div>
            </div>
          ) : currentQ ? (
            <div className="flex flex-1 flex-col gap-3">
              <div className="flex items-center justify-between text-[11px] font-bold text-[#6B6F78]">
                <span>
                  Question {quizIdx + 1} of {quizQuestions.length}
                </span>
                <button
                  type="button"
                  onClick={() => onSeekTo(currentQ.hintSeconds)}
                  className="inline-flex items-center gap-1 text-[#3A78C9] hover:underline"
                >
                  <Clock className="h-3 w-3" />
                  {currentQ.noteTimestamp}
                </button>
              </div>

              <div className="rounded-2xl border border-black/[0.07] bg-[#FAF8F4] p-4">
                {currentQ.conceptLabel && (
                  <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-[#DCF2EB] px-2 py-0.5 text-[10px] font-bold text-[#156950]">
                    <Tag className="h-2.5 w-2.5" />
                    {currentQ.conceptLabel}
                  </span>
                )}
                <p className="text-[13.5px] font-bold leading-snug text-[#141517]">
                  {currentQ.question}
                </p>

                <div className="mt-3 space-y-2">
                  {currentQ.options.map((opt, idx) => {
                    const answered = selectedOpt !== null;
                    const isPicked = selectedOpt === idx;
                    const isRight = idx === currentQ.correctIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={answered}
                        onClick={() => {
                          setSelectedOpt(idx);
                          if (idx === currentQ.correctIndex) {
                            setQuizScore((s) => s + 1);
                          }
                        }}
                        className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2 text-left text-xs transition ${
                          answered
                            ? isRight
                              ? "border-emerald-300 bg-[#E7F4EA] font-bold text-[#14532D]"
                              : isPicked
                                ? "border-red-300 bg-red-50 text-red-700"
                                : "border-black/[0.05] bg-white opacity-60"
                            : "border-black/[0.08] bg-white text-[#25282E] hover:border-[#DF9E32] hover:bg-[#FDF6E6]"
                        }`}
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F3EFE6] text-[10px] font-extrabold text-[#141517]">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="min-w-0 flex-1 leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {selectedOpt !== null && (
                  <p className="mt-3 rounded-xl bg-[#FDF6E6] px-3 py-2 text-[11.5px] leading-relaxed text-[#4E3710]">
                    {currentQ.explanation}
                  </p>
                )}
              </div>

              {selectedOpt !== null && (
                <button
                  type="button"
                  onClick={() => {
                    if (quizIdx + 1 >= quizQuestions.length) {
                      setQuizDone(true);
                    } else {
                      setQuizIdx((i) => i + 1);
                      setSelectedOpt(null);
                    }
                  }}
                  className="rounded-xl bg-[#141517] py-2.5 text-xs font-bold text-white transition hover:bg-[#2A2C31]"
                >
                  {quizIdx + 1 >= quizQuestions.length ? "See Score" : "Next Question"}
                </button>
              )}

              {/* Optional AI Deepen Upgrade for Signed-in Users */}
              {!quizIsAi && user && (
                <div className="mt-auto space-y-2 border-t border-black/[0.06] pt-3">
                  {requiresTurnstile && (
                    <TurnstileWidget
                      ref={turnstileRef}
                      action="ask_ai"
                      onTokenChange={setTurnstileToken}
                      size="flexible"
                      theme={darkMode ? "dark" : "light"}
                      className="w-full"
                    />
                  )}
                  <button
                    type="button"
                    disabled={aiQuizLoading || (requiresTurnstile && !turnstileToken)}
                    onClick={() => void handleDeepenQuizWithAi()}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#DF9E32]/50 bg-[#FCE8BE] py-2 text-[11.5px] font-bold text-[#47310B] transition hover:bg-[#F7DC9F] disabled:opacity-50"
                  >
                    {aiQuizLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    Deepen Quiz with Doo AI (1 ask)
                  </button>
                  {aiQuizError && (
                    <p className="rounded-lg bg-red-50 px-2.5 py-1 text-[11px] text-red-700">
                      {aiQuizError}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
