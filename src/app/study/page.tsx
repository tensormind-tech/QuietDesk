"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Camera,
  Check,
  ChevronDown,
  Clock,
  Download,
  FileText,
  Flame,
  HelpCircle,
  Image as ImageIcon,
  ListVideo,
  Lock,
  Moon,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
} from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { AskAiPanel, type DooLessonContext, type DooStudyEvent } from "@/components/AskAiPanel";
import { ConceptGraphCard } from "@/components/ConceptGraphCard";
import { DiagnosticCard } from "@/components/DiagnosticCard";
import { FocusShieldCard } from "@/components/FocusShieldCard";
import { GoogleIcon } from "@/components/GoogleIcon";
import { MemberGateModal } from "@/components/MemberGateModal";
import { NotesLibraryPanel } from "@/components/NotesLibraryPanel";
import { SnapshotsPanel } from "@/components/SnapshotsPanel";
import { TeachDooModal } from "@/components/TeachDooModal";
import { VideoQuizPanel } from "@/components/VideoQuizPanel";
import {
  detectConceptForNote,
  readAllRevisionCards,
  type RevisionCard,
  type StudyNote,
} from "@/lib/notesIntelligence";
import {
  getConceptGraphForVideo,
  type ConceptNode,
  type SmartCheckpoint,
} from "@/data/conceptGraphs";
import {
  buildVideoDiagnostic,
  readQuizAttempts,
  type QuizAttemptRecord,
} from "@/lib/diagnosticEngine";
import { getLatestFeynmanMap, type FeynmanAttempt } from "@/lib/feynmanStore";
import {
  checkVideoStudyIntent,
  getOnTopicRecommendations,
  type VideoIntentVerdict,
} from "@/lib/studyIntentGuard";
import { formatAuthError } from "@/components/AuthProvider";
import { STARTER_TRACKS, extractYouTubeId } from "@/components/QuietDeskDialogs";
import { STUDY_TIPS, StudyMascot } from "@/components/StudyMascot";
import {
  YouTubeStudyPlayer,
  formatTimestamp,
  parseTimestampToSeconds,
  type HotspotMarker,
  type YouTubePlayerHandle,
} from "@/components/YouTubeStudyPlayer";
import { useAuth } from "@/components/AuthProvider";
import {
  getCourseByVideoId,
  getPlaylistCourses,
  getSeriesByTrack,
  stripLecturePrefix,
} from "@/lib/catalog";
import {
  fetchUserFeedState,
  readLocalOnboardingPrefs,
  recordRecentVideo,
  toggleSavedVideo,
} from "@/lib/firebase";
import {
  fetchCloudStudyData,
  getDooMotivation,
  getStudySnapshot,
  readLocalStudyData,
  recordWatchSeconds,
  syncCloudStudyData,
  type StudyTrackerData,
} from "@/lib/studyTracker";
import {
  deleteSnapshot,
  listSnapshots,
  saveSnapshot,
  updateSnapshotCaption,
  type VideoSnapshot,
} from "@/lib/snapshotStore";
import {
  blobToCompressedDataUrl,
  captureElementFrame,
  isDisplayCaptureSupported,
  startTabCaptureStream,
  stopTabCaptureStream,
} from "@/lib/frameCapture";

interface AiHotspot {
  id: string;
  seconds: number;
  label: string;
}

function StudyRoomContent() {
  const params = useSearchParams();
  const { user, signInWithGoogle } = useAuth();
  const playerRef = useRef<YouTubePlayerHandle | null>(null);
  const captureStreamRef = useRef<MediaStream | null>(null);

  const initialVideo = params.get("v") || "kqtD5dpn9C8";
  const initialTrack = params.get("track") || "python";

  const [videoId, setVideoId] = useState(initialVideo);
  const [videoMeta, setVideoMeta] = useState<{ title: string; channel: string } | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [urlInput, setUrlInput] = useState("");
  const [buddyOpen, setBuddyOpen] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const [tipIdx, setTipIdx] = useState(0);
  const [tab, setTab] = useState<"notes" | "snaps" | "quiz" | "ai">("ai");
  const [noteInput, setNoteInput] = useState("");
  const [liveTime, setLiveTime] = useState(0);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [revisionCards, setRevisionCards] = useState<RevisionCard[]>([]);
  const [snapshots, setSnapshots] = useState<VideoSnapshot[]>([]);
  const [aiHotspots, setAiHotspots] = useState<AiHotspot[]>([]);
  const [transcriptOpen, setTranscriptOpen] = useState(false);
  const [transcriptContext, setTranscriptContext] = useState("");
  const [latestQuizScore, setLatestQuizScore] = useState<string | null>(null);
  const [captureActive, setCaptureActive] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState(false);
  const [goalMinutes, setGoalMinutes] = useState(30);
  const [learnerLevel, setLearnerLevel] = useState<string>("beginner");
  const [studyData, setStudyData] = useState<StudyTrackerData>({ days: {}, bestStreak: 0 });
  const [quizAttempts, setQuizAttempts] = useState<QuizAttemptRecord[]>([]);
  const [feynmanMap, setFeynmanMap] = useState<Record<string, FeynmanAttempt>>({});
  const [teachNode, setTeachNode] = useState<ConceptNode | null>(null);
  const [activeCheckpoint, setActiveCheckpoint] = useState<SmartCheckpoint | null>(null);
  const [showGuestLoginCard, setShowGuestLoginCard] = useState(false);
  const [guestCardDismissed, setGuestCardDismissed] = useState(false);
  const [guestSigningIn, setGuestSigningIn] = useState(false);
  const [guestSignInErr, setGuestSignInErr] = useState<string | null>(null);
  const [memberGateFeature, setMemberGateFeature] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [visitedCs50, setVisitedCs50] = useState<string[]>([]);
  const [aiPrefill, setAiPrefill] = useState<string | null>(null);
  const [dooStudyEvent, setDooStudyEvent] = useState<DooStudyEvent | null>(null);
  const [customIntentLabel, setCustomIntentLabel] = useState<string | null>(null);
  const [intentStatus, setIntentStatus] = useState<
    "checking" | "allowed" | "warn_switch" | "blocked"
  >(() => (getCourseByVideoId(initialVideo) ? "allowed" : "checking"));
  const [intentVerdict, setIntentVerdict] = useState<VideoIntentVerdict | null>(null);
  const celebratedGoalRef = useRef(false);
  const guestSecondsRef = useRef(0);
  const seenCheckpointsRef = useRef<Set<string>>(new Set());
  const syncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setQuizAttempts(readQuizAttempts());
    setFeynmanMap(getLatestFeynmanMap(videoId));
    setActiveCheckpoint(null);
    seenCheckpointsRef.current = new Set();
  }, [videoId]);

  useEffect(() => {
    if (user) {
      setShowGuestLoginCard(false);
    }
  }, [user]);

  useEffect(() => {
    try {
      setDarkMode(localStorage.getItem("quietdesk-study-dark") === "1");
    } catch {}
  }, []);

  const toggleDarkMode = () => {
    setDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("quietdesk-study-dark", next ? "1" : "0");
      } catch {}
      return next;
    });
  };

  const storageKey = `quietdesk-notes-${videoId}`;
  const activeCourseObj = getCourseByVideoId(videoId);
  const activeTrackObj = STARTER_TRACKS.find((t) => t.id === initialTrack);
  const activeSeries = getSeriesByTrack(activeCourseObj?.track);
  const isSeries = Boolean(activeSeries);
  const sessionIntentLabel =
    customIntentLabel ||
    (activeTrackObj
      ? `${activeTrackObj.title} Track`
      : activeSeries
        ? activeSeries.shortLabel
        : "Focused Study");
  const recommendedAlternatives = useMemo(
    () => getOnTopicRecommendations(activeCourseObj?.track || initialTrack, 3),
    [activeCourseObj?.track, initialTrack]
  );
  const playlistCourses = useMemo(
    () => (activeSeries ? getPlaylistCourses(activeSeries.track) : []),
    [activeSeries]
  );
  const playlistIdx = useMemo(
    () => playlistCourses.findIndex((c) => c.videoId === videoId),
    [playlistCourses, videoId]
  );

  // Remember which structured course lectures the learner opened (merges legacy CS50 key too)
  useEffect(() => {
    if (!activeSeries) return;
    try {
      const legacy = localStorage.getItem("quietdesk-cs50-visited-v1");
      const current = localStorage.getItem("quietdesk-series-visited-v1");
      const prev = Array.from(
        new Set([
          ...(legacy ? (JSON.parse(legacy) as string[]) : []),
          ...(current ? (JSON.parse(current) as string[]) : []),
        ])
      );
      const next = prev.includes(videoId) ? prev : [...prev, videoId];
      setVisitedCs50(next);
      localStorage.setItem("quietdesk-series-visited-v1", JSON.stringify(next));
    } catch {}
  }, [activeSeries, videoId]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 2600);
  }, []);

  const notifyDoo = useCallback(
    (pose: DooStudyEvent["pose"], message: string) => {
      setDooStudyEvent({ id: Date.now(), pose, message });
    },
    []
  );

  // Stop tab capture cleanly when leaving /study
  useEffect(() => {
    return () => {
      stopTabCaptureStream(captureStreamRef.current);
      captureStreamRef.current = null;
    };
  }, []);

  // Authoritative YouTube metadata + Study Intent Guard check BEFORE mounting player
  const sessionIntentRef = useRef(sessionIntentLabel);
  sessionIntentRef.current = sessionIntentLabel;

  useEffect(() => {
    const known = getCourseByVideoId(videoId);
    if (known) {
      setVideoMeta({ title: known.title, channel: known.channel });
      setIntentStatus("allowed");
      setIntentVerdict({
        isEducational: true,
        alignment: "aligned",
        confidence: 100,
        detectedSubject: known.topic.toUpperCase(),
        reason: "Verified lesson from QuietDesk's curated library.",
        suggestedAction: "allow",
        dooMessage: "Curated and distraction-free — you're good to go!",
        videoTitle: known.title,
        videoChannel: known.channel,
        source: "catalog",
      });
      return;
    }

    let cancelled = false;
    setIntentStatus("checking");
    setIntentVerdict(null);
    setVideoMeta({ title: "Checking video alignment…", channel: "YouTube" });
    const activeIntent = sessionIntentRef.current;

    fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`
    )
      .then((res) => (res.ok ? res.json() : null))
      .then(async (data: { title?: string; author_name?: string } | null) => {
        if (cancelled) return;
        const title = data?.title || `YouTube Video (${videoId})`;
        const channel = data?.author_name || "YouTube";
        setVideoMeta({ title, channel });

        const verdict = await checkVideoStudyIntent({
          videoId,
          videoTitle: title,
          videoChannel: channel,
          intendedTopic: activeIntent,
        });
        if (cancelled) return;
        setIntentVerdict(verdict);
        setIntentStatus(
          verdict.suggestedAction === "block"
            ? "blocked"
            : verdict.suggestedAction === "warn_switch"
              ? "warn_switch"
              : "allowed"
        );
      })
      .catch(async () => {
        if (cancelled) return;
        const title = `YouTube Video (${videoId})`;
        const channel = "YouTube";
        setVideoMeta({ title, channel });
        const verdict = await checkVideoStudyIntent({
          videoId,
          videoTitle: title,
          videoChannel: channel,
          intendedTopic: activeIntent,
        });
        if (cancelled) return;
        setIntentVerdict(verdict);
        setIntentStatus(
          verdict.suggestedAction === "block"
            ? "blocked"
            : verdict.suggestedAction === "warn_switch"
              ? "warn_switch"
              : "allowed"
        );
      });

    return () => {
      cancelled = true;
    };
  }, [videoId]);

  const resolvedTitle = videoMeta?.title || activeCourseObj?.title || `YouTube Lesson (${videoId})`;
  const resolvedChannel = videoMeta?.channel || activeCourseObj?.channel || "YouTube";

  useEffect(() => {
    setRevisionCards(readAllRevisionCards());
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<StudyNote>[];
        setNotes(
          parsed
            .map((n) => ({
              id: n.id || crypto.randomUUID(),
              timestamp: n.timestamp || "00:00",
              seconds:
                typeof n.seconds === "number"
                  ? n.seconds
                  : parseTimestampToSeconds(n.timestamp || "00:00"),
              text: n.text || "",
              kind: n.kind === "ai" ? ("ai" as const) : ("note" as const),
              conceptId: n.conceptId,
              conceptLabel: n.conceptLabel,
              dismissedConceptId: n.dismissedConceptId,
            }))
            .sort((a, b) => a.seconds - b.seconds)
        );
      } else {
        setNotes([]);
      }
    } catch {
      setNotes([]);
    }
    setAiHotspots([]);
    setTranscriptContext("");
    setLatestQuizScore(null);
    listSnapshots(videoId).then(setSnapshots).catch(() => setSnapshots([]));
  }, [storageKey, videoId]);

  useEffect(() => {
    // Never save blocked or unverified entertainment videos to Continue Learning history
    if (intentStatus !== "allowed" && intentStatus !== "warn_switch") return;
    if (!resolvedTitle || resolvedTitle.startsWith("Loading") || resolvedTitle.startsWith("Checking")) return;
    recordRecentVideo(user?.uid ?? null, {
      videoId,
      track: activeCourseObj?.track ?? initialTrack,
      title: resolvedTitle,
      channel: resolvedChannel,
    }).catch(() => {});
  }, [intentStatus, videoId, initialTrack, user?.uid, activeCourseObj?.track, resolvedTitle, resolvedChannel]);

  useEffect(() => {
    const localPrefs = readLocalOnboardingPrefs();
    if (localPrefs?.dailyGoalMinutes) {
      setGoalMinutes(localPrefs.dailyGoalMinutes);
    }
    if (localPrefs?.level) {
      setLearnerLevel(localPrefs.level);
    }
    const localData = readLocalStudyData();
    setStudyData(localData);
    const snap = getStudySnapshot(localPrefs?.dailyGoalMinutes ?? 30, localData);
    if (snap.goalMet) celebratedGoalRef.current = true;

    fetchUserFeedState(user?.uid ?? null)
      .then((s) => {
        setSavedIds(s.savedVideoIds);
        if (s.prefs?.dailyGoalMinutes) {
          setGoalMinutes(s.prefs.dailyGoalMinutes);
        }
      })
      .catch(() => {});

    fetchCloudStudyData(user?.uid ?? null)
      .then((merged) => setStudyData(merged))
      .catch(() => {});

    return () => {
      if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    };
  }, [user?.uid]);

  const handlePlayingTick = useCallback(
    (delta: number) => {
      // Never count off-topic/blocked videos toward Daily Watch Goal
      if (intentStatus === "blocked" || intentStatus === "checking") return;
      const next = recordWatchSeconds(videoId, delta);
      setStudyData(next);
      const snap = getStudySnapshot(goalMinutes, next);
      if (snap.goalMet && !celebratedGoalRef.current) {
        celebratedGoalRef.current = true;
        showToast(`Daily goal crushed! ${snap.todayMinutes} min studied today.`);
      }
      if (!user && !guestCardDismissed) {
        guestSecondsRef.current += delta;
        if (guestSecondsRef.current >= 60) {
          setShowGuestLoginCard(true);
        }
      }
      if (user?.uid) {
        if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = window.setTimeout(() => {
          void syncCloudStudyData(user.uid, next);
        }, 25_000);
      }
    },
    [intentStatus, videoId, goalMinutes, showToast, user, guestCardDismissed]
  );

  const studySnapshot = useMemo(
    () => getStudySnapshot(goalMinutes, studyData),
    [goalMinutes, studyData]
  );
  const liveMotivation = useMemo(
    () => getDooMotivation(studySnapshot, tipIdx),
    [studySnapshot, tipIdx]
  );

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setFocusSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const captureCurrentSeconds = useCallback(() => {
    return Math.floor(playerRef.current?.getCurrentTime() ?? liveTime ?? 0);
  }, [liveTime]);

  const storeNewSnapshot = useCallback(
    async (dataUrl: string, caption = "") => {
      const sec = captureCurrentSeconds();
      const snap: VideoSnapshot = {
        id: crypto.randomUUID(),
        videoId,
        seconds: sec,
        timestamp: formatTimestamp(sec),
        caption,
        dataUrl,
        createdAt: new Date().toISOString(),
      };
      await saveSnapshot(snap);
      setSnapshots((prev) => [...prev, snap].sort((a, b) => a.seconds - b.seconds));
      setTab("snaps");
      showToast(`Frame snapped at ${snap.timestamp}`);
      notifyDoo("notes", `Nice snap at ${snap.timestamp}! Ask me to break it down.`);
    },
    [captureCurrentSeconds, videoId, showToast, notifyDoo]
  );

  // Global Ctrl+V screenshot paste fallback
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          e.preventDefault();
          if (!user) {
            setMemberGateFeature("Screenshot Paste & Snaps");
            return;
          }
          const blob = item.getAsFile();
          if (!blob) continue;
          blobToCompressedDataUrl(blob)
            .then((dataUrl) => storeNewSnapshot(dataUrl, "Pasted screenshot"))
            .catch(() => showToast("Could not read pasted image."));
          return;
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [user, storeNewSnapshot, showToast]);

  const handleStopCapture = useCallback(() => {
    stopTabCaptureStream(captureStreamRef.current);
    captureStreamRef.current = null;
    setCaptureActive(false);
  }, []);

  const handleSnapFrame = useCallback(async () => {
    if (!user) {
      setMemberGateFeature("Video Frame Capture (Snap)");
      return;
    }
    const playerEl = playerRef.current?.getPlayerElement();
    if (!playerEl) return;

    if (!isDisplayCaptureSupported()) {
      showToast("Tab capture unavailable — press Ctrl+V to paste a screenshot.");
      setTab("snaps");
      return;
    }

    setCapturing(true);
    try {
      let stream = captureStreamRef.current;
      if (!stream || !stream.active) {
        stream = await startTabCaptureStream(() => {
          captureStreamRef.current = null;
          setCaptureActive(false);
        });
        captureStreamRef.current = stream;
        setCaptureActive(true);
        // Give browser UI a beat to settle after closing the share-tab dialog
        await new Promise((r) => window.setTimeout(r, 220));
      }
      const dataUrl = await captureElementFrame(stream, playerEl);
      await storeNewSnapshot(dataUrl);
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "AbortError") {
        showToast("Capture cancelled — you can also paste with Ctrl+V.");
      } else {
        showToast("Could not snap frame — try Ctrl+V screenshot paste.");
      }
    } finally {
      setCapturing(false);
    }
  }, [user, showToast, storeNewSnapshot]);

  const handleDeleteSnapshot = async (id: string) => {
    await deleteSnapshot(id);
    setSnapshots((prev) => prev.filter((s) => s.id !== id));
  };

  const handleUpdateCaption = async (id: string, caption: string) => {
    await updateSnapshotCaption(id, caption);
    setSnapshots((prev) => prev.map((s) => (s.id === id ? { ...s, caption } : s)));
  };

  const formatTimer = (s: number) => {
    const mins = Math.floor(s / 60).toString().padStart(2, "0");
    const secs = (s % 60).toString().padStart(2, "0");
    return `${mins}:${secs}`;
  };

  const isSaved = savedIds.includes(videoId);
  const handleToggleSave = async () => {
    const next = await toggleSavedVideo(user?.uid ?? null, videoId, savedIds);
    setSavedIds(next);
  };

  const persist = (next: StudyNote[]) => {
    const sorted = [...next].sort((a, b) => a.seconds - b.seconds);
    setNotes(sorted);
    try {
      localStorage.setItem(storageKey, JSON.stringify(sorted));
    } catch {}
  };

  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    if (!user && notes.length >= 3) {
      setMemberGateFeature("Unlimited Timestamped Notes");
      return;
    }
    const seconds = captureCurrentSeconds();
    const suggestion = detectConceptForNote(trimmed, conceptGraph, resolvedTitle);
    persist([
      ...notes,
      {
        id: crypto.randomUUID(),
        timestamp: formatTimestamp(seconds),
        seconds,
        text: trimmed,
        kind: "note",
      },
    ]);
    setNoteInput("");
    if (suggestion) {
      showToast(`Saved! Possible concept link: ${suggestion.conceptLabel}`);
      notifyDoo("eureka", `Ooh — I spotted "${suggestion.conceptLabel}" in your new note!`);
    } else {
      notifyDoo("notes", `Note saved at ${formatTimestamp(seconds)}! Keep building your library.`);
    }
  };

  const handleAttachConcept = (
    noteId: string,
    conceptId: string,
    conceptLabel: string
  ) => {
    persist(
      notes.map((n) =>
        n.id === noteId
          ? { ...n, conceptId, conceptLabel, dismissedConceptId: undefined }
          : n
      )
    );
    showToast(`Attached note to "${conceptLabel}"`);
    notifyDoo("celebrate", `Linked to ${conceptLabel}! That makes revision way easier.`);
  };

  const handleDismissConceptSuggestion = (noteId: string, conceptId: string) => {
    persist(
      notes.map((n) =>
        n.id === noteId ? { ...n, dismissedConceptId: conceptId } : n
      )
    );
  };

  const deleteNote = (id: string) => {
    persist(notes.filter((n) => n.id !== id));
  };

  const seekToSeconds = (seconds: number) => {
    playerRef.current?.seekTo(seconds, true);
  };

  const exportMarkdown = () => {
    const mdLines = [
      `# ${resolvedTitle}`,
      `> **Channel:** ${resolvedChannel}  `,
      `> **Watch:** https://www.youtube.com/watch?v=${videoId}  `,
      `> **Exported from QuietDesk**`,
      "",
      "## Timestamped Notes",
      "",
      ...(notes.length
        ? notes.map((n) => {
            const link = `https://youtu.be/${videoId}?t=${Math.floor(n.seconds)}s`;
            const tag = n.kind === "ai" ? " *(Tutor Note)*" : "";
            const conceptTag = n.conceptLabel ? ` \`#${n.conceptLabel}\`` : "";
            return `- **[[${n.timestamp}](${link})]**${tag}${conceptTag} ${n.text}`;
          })
        : ["_No notes saved yet._"]),
    ];

    const lessonCards = revisionCards.filter((c) => c.videoId === videoId);
    if (lessonCards.length > 0) {
      mdLines.push(
        "",
        `## Revision Cards (${lessonCards.length})`,
        "",
        ...lessonCards.map(
          (c) =>
            `- **${c.conceptLabel}** (${c.timestamp}) — **Q:** ${c.front}  \n  **A:** ${c.back}`
        )
      );
    }

    if (snapshots.length > 0) {
      mdLines.push(
        "",
        `## Captured Frames (${snapshots.length})`,
        "",
        ...snapshots.map((s) => {
          const link = `https://youtu.be/${videoId}?t=${Math.floor(s.seconds)}s`;
          return `- **[[${s.timestamp}](${link})]** ${s.caption || "Saved video frame"} *(stored locally in QuietDesk Snaps)*`;
        })
      );
    }

    if (latestQuizScore) {
      mdLines.push("", "## Comprehension Check", "", `- Latest quiz score: **${latestQuizScore}**`);
    }

    const blob = new Blob([mdLines.join("\n") + "\n"], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `quietdesk-${videoId}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(urlInput);
    if (id) {
      setVideoId(id);
      setUrlInput("");
    }
  };

  const handleSaveAiNote = (text: string, tag: string, seconds?: number) => {
    const sec =
      typeof seconds === "number" ? Math.floor(seconds) : parseTimestampToSeconds(tag);
    persist([
      ...notes,
      {
        id: crypto.randomUUID(),
        timestamp: formatTimestamp(sec),
        seconds: sec,
        text,
        kind: "ai",
      },
    ]);
  };

  const handleQuestionAsked = (questionText: string, seconds: number) => {
    setAiHotspots((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        seconds,
        label: questionText.slice(0, 60),
      },
    ]);
  };

  const hotspots = useMemo<HotspotMarker[]>(() => {
    const noteDots: HotspotMarker[] = notes.map((n) => ({
      id: `note-${n.id}`,
      seconds: n.seconds,
      label: n.text.slice(0, 60),
      kind: n.kind === "ai" ? "ai" : "note",
    }));
    const snapDots: HotspotMarker[] = snapshots.map((s) => ({
      id: `snap-${s.id}`,
      seconds: s.seconds,
      label: s.caption ? `Snap: ${s.caption}` : "Captured frame",
      kind: "snap",
    }));
    const aiDots: HotspotMarker[] = aiHotspots.map((h) => ({
      id: `ai-${h.id}`,
      seconds: h.seconds,
      label: `AI: ${h.label}`,
      kind: "ai",
    }));
    return [...noteDots, ...snapDots, ...aiDots];
  }, [notes, snapshots, aiHotspots]);

  const videoDiagnostic = useMemo(
    () =>
      buildVideoDiagnostic({
        videoId,
        videoTitle: resolvedTitle,
        signals: hotspots.map((h) => ({
          seconds: h.seconds,
          label: h.label,
          kind: h.kind,
        })),
        allAttempts: quizAttempts,
      }),
    [videoId, resolvedTitle, hotspots, quizAttempts]
  );

  const conceptGraph = useMemo(
    () => getConceptGraphForVideo(videoId, resolvedTitle),
    [videoId, resolvedTitle]
  );

  // Determine the active concept node matching the learner's current timestamp
  const activeConceptNode = useMemo(() => {
    const sorted = [...conceptGraph.nodes].sort(
      (a, b) => a.timestampSeconds - b.timestampSeconds
    );
    let current = sorted[0] ?? null;
    for (const node of sorted) {
      if (liveTime >= node.timestampSeconds - 15) {
        current = node;
      }
    }
    return current;
  }, [conceptGraph.nodes, liveTime]);

  const activeTopicTitle =
    activeConceptNode && !conceptGraph.isCustomFallback
      ? activeConceptNode.label
      : resolvedTitle;
  const activeTopicSummary =
    activeConceptNode && !conceptGraph.isCustomFallback
      ? activeConceptNode.shortDesc
      : activeCourseObj?.summary ||
        `Ask Doo to unpack any moment from ${resolvedChannel} at ${formatTimestamp(liveTime)}.`;
  const activeTopicThumb = useMemo(() => {
    const nearbySnap = [...snapshots]
      .reverse()
      .find((s) => Math.abs(s.seconds - liveTime) <= 25);
    return nearbySnap?.dataUrl || `https://i.ytimg.com/vi/${videoId}/mqdefault.jpg`;
  }, [snapshots, liveTime, videoId]);

  // Trigger non-blocking Smart Pause Checkpoints during playback
  useEffect(() => {
    if (!conceptGraph.checkpoints.length || activeCheckpoint) return;
    for (const cp of conceptGraph.checkpoints) {
      if (
        !seenCheckpointsRef.current.has(cp.id) &&
        Math.abs(liveTime - cp.seconds) <= 2 &&
        liveTime > 5
      ) {
        seenCheckpointsRef.current.add(cp.id);
        setActiveCheckpoint(cp);
        break;
      }
    }
  }, [liveTime, conceptGraph.checkpoints, activeCheckpoint]);

  const handleGuestGoogleSignIn = async () => {
    setGuestSignInErr(null);
    setGuestSigningIn(true);
    try {
      await signInWithGoogle();
      setShowGuestLoginCard(false);
    } catch (err) {
      setGuestSignInErr(formatAuthError(err));
    } finally {
      setGuestSigningIn(false);
    }
  };

  const currentTimestampLabel = formatTimestamp(liveTime);
  const notesSummary = useMemo(
    () =>
      notes
        .map(
          (n) =>
            `[${n.timestamp}]${n.conceptLabel ? ` (#${n.conceptLabel})` : ""} ${n.text}`
        )
        .join("\n")
        .slice(0, 1450),
    [notes]
  );

  const dooLessonContext = useMemo<DooLessonContext>(() => {
    const prereqLabels = activeConceptNode
      ? activeConceptNode.prerequisites
          .map((pid) => conceptGraph.nodes.find((n) => n.id === pid)?.label)
          .filter((l): l is string => Boolean(l))
      : [];
    const roadmap = [...conceptGraph.nodes]
      .sort((a, b) => a.timestampSeconds - b.timestampSeconds)
      .map((n) => `${formatTimestamp(n.timestampSeconds)} ${n.label}`);
    const missedConcepts = videoDiagnostic.weakMoments
      .filter((w) => w.missedQuizCount > 0 || w.severity >= 3)
      .slice(0, 3)
      .map((w) => `${w.headline} (${w.timestamp})`);
    const snapsSummary = snapshots
      .filter((s) => s.caption && s.caption.trim())
      .slice(0, 5)
      .map((s) => `[${s.timestamp}] ${s.caption.trim()}`)
      .join("; ");

    return {
      courseLabel: activeSeries?.shortLabel || activeTrackObj?.title || activeCourseObj?.track,
      lessonSummary: activeCourseObj?.summary,
      learnerLevel,
      activeConceptTitle: activeTopicTitle,
      activeConceptDesc: activeTopicSummary,
      activeConceptQuestion:
        activeConceptNode && !conceptGraph.isCustomFallback
          ? activeConceptNode.dooQuestion
          : undefined,
      prerequisites: prereqLabels,
      conceptRoadmap: conceptGraph.isCustomFallback ? [] : roadmap,
      missedConcepts,
      snapsSummary: snapsSummary || undefined,
      latestQuizScore,
    };
  }, [
    activeConceptNode,
    activeCourseObj?.summary,
    activeCourseObj?.track,
    activeSeries?.shortLabel,
    activeTopicSummary,
    activeTopicTitle,
    activeTrackObj?.title,
    conceptGraph.isCustomFallback,
    conceptGraph.nodes,
    latestQuizScore,
    learnerLevel,
    snapshots,
    videoDiagnostic.weakMoments,
  ]);

  return (
    <div
      data-study-theme={darkMode ? "dark" : "light"}
      className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#141517] transition-colors duration-200"
    >
      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 inline-flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#141517] px-4 py-2 text-xs font-semibold text-white shadow-xl"
        >
          <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
          {toast}
        </div>
      )}

      {/* Minimal Header */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.07] bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3">
          <Link
            href="/feed"
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.08] bg-[#FAF8F4] px-3 py-1.5 text-xs font-semibold text-[#141517] transition hover:bg-[#F2EFE8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            My Feed
          </Link>
          <div className="flex items-center gap-2 font-bold">
            <LotusLogo className="h-5 w-6" />
            <span className="text-[16px] tracking-tight">QuietDesk</span>
          </div>
          <span className="qd-amber-badge hidden rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-[#4A340E] sm:inline-flex">
            {sessionIntentLabel}
          </span>
        </div>

        <form onSubmit={handleLoadUrl} className="flex min-w-0 flex-1 max-w-sm items-center gap-2">
          <input
            type="text"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Paste any YouTube URL..."
            aria-label="Paste any YouTube URL"
            className="w-full min-w-0 rounded-full border border-black/[0.09] bg-[#F6F4EF] px-3.5 py-1.5 text-xs text-[#141517] placeholder:text-[#868A93] focus:border-[#DF9E32] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-[#141517] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2B2D33]"
          >
            Load
          </button>
        </form>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-pressed={darkMode}
            aria-label={darkMode ? "Switch Study Room to light mode" : "Switch Study Room to dark mode"}
            title={darkMode ? "Light mode (Study Room)" : "Dark mode (Study Room)"}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-3 py-1.5 text-xs font-semibold text-[#141517] transition hover:bg-[#F5F2EB]"
          >
            {darkMode ? (
              <>
                <Sun className="h-3.5 w-3.5 text-[#F6C971]" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleToggleSave}
            aria-pressed={isSaved}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
              isSaved
                ? "border-[#DF9E32]/40 bg-[#FCE8BE] text-[#141517]"
                : "border-black/[0.1] bg-white text-[#141517] hover:bg-[#F5F2EB]"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isSaved ? "fill-current" : ""}`} />
            {isSaved ? "Saved" : "Save"}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!user) {
                setMemberGateFeature("Export .md Study Pack");
                return;
              }
              exportMarkdown();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#141517] transition hover:bg-[#F5F2EB]"
          >
            {user ? (
              <Download className="h-3.5 w-3.5" />
            ) : (
              <Lock className="h-3 w-3 text-[#C98216]" />
            )}
            Export .md
          </button>
        </div>
      </header>

      {/* Main Split Study Room (3-column Course Studio when watching a Playlist!) */}
      <main
        className={`mx-auto grid w-full flex-1 grid-cols-1 gap-5 p-4 lg:p-6 ${
          isSeries && playlistCourses.length > 0 && sidebarOpen
            ? "max-w-[1620px] lg:grid-cols-[248px_minmax(0,1.45fr)_minmax(330px,0.95fr)] xl:grid-cols-[278px_minmax(0,1.55fr)_minmax(360px,0.95fr)]"
            : "max-w-[1440px] lg:grid-cols-[minmax(0,1.6fr)_minmax(360px,1fr)]"
        }`}
      >
        {/* Left-Side Course Curriculum Sidebar (for all structured CS50 courses) */}
        {isSeries && activeSeries && playlistCourses.length > 0 && sidebarOpen && (
          <aside
            aria-label={`${activeSeries.shortLabel} Course Playlist`}
            className="flex flex-col overflow-hidden rounded-2xl border border-black/[0.07] bg-white shadow-xs lg:sticky lg:top-4 lg:h-[calc(100vh-100px)]"
          >
            <div className="border-b border-black/[0.06] bg-[#FCFBF8] p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                    <ListVideo className="h-3 w-3 text-[#C98216]" />
                    Course Playlist
                  </span>
                  <h2 className="mt-0.5 truncate text-[14px] font-extrabold text-[#141517]">
                    {activeSeries.shortLabel}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Collapse course sidebar"
                  title="Hide playlist sidebar"
                  className="rounded-lg border border-black/[0.08] bg-white px-2 py-1 text-[11px] font-bold text-[#555961] transition hover:bg-[#F3EFE6]"
                >
                  Hide
                </button>
              </div>

              <div className="mt-2.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EFECE5]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#F4B44E] to-[#DF8B1A] transition-all duration-500"
                    style={{
                      width: `${Math.round(
                        (visitedCs50.filter((id) =>
                          playlistCourses.some((c) => c.videoId === id)
                        ).length /
                          playlistCourses.length) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <span className="shrink-0 text-[10.5px] font-bold tabular-nums text-[#6B6F78]">
                  {
                    visitedCs50.filter((id) =>
                      playlistCourses.some((c) => c.videoId === id)
                    ).length
                  }
                  /{playlistCourses.length}
                </span>
              </div>
            </div>

            <div className="qd-slim-scroll max-h-64 flex-1 space-y-1 overflow-y-auto p-2 lg:max-h-none">
              {playlistCourses.map((lec, idx) => {
                const active = lec.videoId === videoId;
                const seen = visitedCs50.includes(lec.videoId);
                return (
                  <button
                    key={lec.videoId}
                    type="button"
                    onClick={() => setVideoId(lec.videoId)}
                    className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-2.5 text-left transition ${
                      active
                        ? "border-[#DF9E32]/50 bg-[#FCE8BE] text-[#141517]"
                        : "border-transparent bg-transparent text-[#3C4048] hover:bg-[#FAF8F4]"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-extrabold tabular-nums ${
                        active
                          ? "bg-[#141517] text-[#F8D072]"
                          : seen
                            ? "bg-[#E7F4EA] text-[#1E6A31]"
                            : "bg-[#F3EFE6] text-[#555961]"
                      }`}
                    >
                      {seen && !active ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        `W${idx}`
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`truncate text-[12px] leading-tight ${
                          active ? "font-extrabold" : "font-semibold"
                        }`}
                      >
                        {stripLecturePrefix(lec.title)}
                      </p>
                      <p className="mt-0.5 text-[10px] font-semibold text-[#7A7E87]">
                        Lecture {idx} · {lec.duration}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 border-t border-black/[0.06] bg-[#FCFBF8] p-2.5">
              <button
                type="button"
                disabled={playlistIdx <= 0}
                onClick={() => {
                  const prev = playlistCourses[playlistIdx - 1];
                  if (prev) setVideoId(prev.videoId);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-full border border-black/[0.1] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#141517] transition hover:bg-[#F2EFE8] disabled:opacity-40"
              >
                <ArrowLeft className="h-3 w-3" />
                Prev
              </button>
              <button
                type="button"
                disabled={playlistIdx < 0 || playlistIdx >= playlistCourses.length - 1}
                onClick={() => {
                  const next = playlistCourses[playlistIdx + 1];
                  if (next) setVideoId(next.videoId);
                }}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-[#141517] px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#2A2C31] disabled:opacity-40"
              >
                Next
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </aside>
        )}

        {/* Center: Distraction-Free IFrame API Player + Hotspot Timeline */}
        <section className="flex min-w-0 flex-col gap-3">
          {isSeries && playlistCourses.length > 0 && !sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#E6C584]/55 bg-[#FDF6E6] px-3 py-1.5 text-[11.5px] font-bold text-[#4A340E] transition hover:bg-[#FCE8BE]"
            >
              <ListVideo className="h-3.5 w-3.5 text-[#C98216]" />
              Show Course Playlist ({playlistCourses.length})
            </button>
          )}
          {/* Adjacent educational subject nudge (allows switching intent cleanly) */}
          {intentStatus === "warn_switch" && intentVerdict && (
            <div className="qd-pop flex flex-col items-start justify-between gap-2.5 rounded-2xl border border-[#DF9E32]/60 bg-[#FDF5E3] px-4 py-3 text-xs sm:flex-row sm:items-center">
              <div className="min-w-0">
                <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                  Intent Check · Different Subject
                </p>
                <p className="mt-0.5 text-[12.5px] font-semibold text-[#2E2616]">
                  {intentVerdict.reason}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCustomIntentLabel(intentVerdict.detectedSubject);
                    setIntentStatus("allowed");
                    showToast(`Session focus updated to ${intentVerdict.detectedSubject}`);
                  }}
                  className="rounded-full bg-[#141517] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#2A2C31]"
                >
                  Switch to {intentVerdict.detectedSubject}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const fallback = recommendedAlternatives[0];
                    if (fallback) setVideoId(fallback.videoId);
                  }}
                  className="rounded-full border border-black/[0.12] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#141517] hover:bg-[#F3EFE6]"
                >
                  Stay on {sessionIntentLabel}
                </button>
              </div>
            </div>
          )}

          {/* Focus Shield Gate — NEVER mounts distraction/off-topic video into YouTube iframe */}
          {intentStatus === "checking" ? (
            <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-[#E6C584]/55 bg-white p-6 text-center shadow-sm">
              <StudyMascot pose="search" size={96} />
              <p className="mt-2 text-[14px] font-extrabold text-[#141517]">
                Checking video against your study intent…
              </p>
              <p className="mt-1 text-[12px] text-[#666A73]">
                Making sure this matches <strong>{sessionIntentLabel}</strong> before playback starts.
              </p>
            </div>
          ) : intentStatus === "blocked" && intentVerdict ? (
            <FocusShieldCard
              verdict={intentVerdict}
              intendedLabel={sessionIntentLabel}
              recommendations={recommendedAlternatives}
              onPickLesson={(course) => {
                setCustomIntentLabel(null);
                setVideoId(course.videoId);
              }}
            />
          ) : (
            <YouTubeStudyPlayer
              ref={playerRef}
              videoId={videoId}
              hotspots={hotspots}
              onTimeUpdate={(sec) => setLiveTime(sec)}
              onPlayingTick={handlePlayingTick}
              onHotspotClick={(marker) =>
                setTab(marker.kind === "snap" ? "snaps" : "notes")
              }
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/[0.06] bg-white px-4 py-3 text-xs text-[#545861]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate font-bold text-[#141517]">{resolvedTitle}</p>
                {intentStatus === "allowed" && intentVerdict && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E7F4EA] px-2 py-0.5 text-[10px] font-bold text-[#1E6A31]">
                    <ShieldCheck className="h-3 w-3" />
                    On-topic
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#7A7E87]">
                {resolvedChannel} · Tip: press Ctrl+V anywhere to paste a screenshot
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={capturing}
                onClick={() => void handleSnapFrame()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#DCF2EB] px-3 py-1.5 font-semibold text-[#156950] transition hover:bg-[#C6EAE0] disabled:opacity-60"
              >
                {captureActive && (
                  <span className="h-2 w-2 rounded-full bg-[#1C9B76]" aria-hidden="true" />
                )}
                <Camera className="h-3.5 w-3.5" />
                {capturing ? "Snapping…" : `Snap ${currentTimestampLabel}`}
                {!user && <Lock className="h-3 w-3 text-[#156950]/80" />}
              </button>
              <button
                type="button"
                onClick={() => setBuddyOpen((v) => !v)}
                aria-expanded={buddyOpen}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold transition ${
                  buddyOpen
                    ? "border-[#DF9E32]/50 bg-[#FDF1D4] text-[#141517]"
                    : "border-black/[0.08] bg-[#FAF8F4] text-[#2E3036] hover:bg-[#F3EFE6]"
                }`}
              >
                <StudyMascot
                  pose={timerRunning ? "focus" : focusSeconds === 0 ? "sleep" : "wave"}
                  size={26}
                />
                Doo ({formatTimer(focusSeconds)})
              </button>
              <button
                type="button"
                onClick={() => setTranscriptOpen((v) => !v)}
                aria-expanded={transcriptOpen}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-semibold transition ${
                  transcriptContext.trim()
                    ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                    : "border-black/[0.08] bg-[#FAF8F4] text-[#2E3036] hover:bg-[#F3EFE6]"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                {transcriptContext.trim() ? "Transcript added" : "Add transcript"}
              </button>
              <button
                type="button"
                onClick={() => setTab("ai")}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FCE8BE] px-3 py-1.5 font-semibold text-[#47310B] transition hover:bg-[#F9DC9E]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#C98216]" />
                Ask AI
              </button>
            </div>
          </div>

          {/* Live Daily Watch Goal & Doo Motivation Strip */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E6C584]/45 bg-[#FDF6E6] px-4 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <div className="flex shrink-0 items-center gap-1.5 font-bold text-[#141517]">
                <Target
                  className={`h-3.5 w-3.5 ${
                    studySnapshot.goalMet ? "text-[#1E8E5A]" : "text-[#C98216]"
                  }`}
                />
                <span className="tabular-nums">
                  {studySnapshot.todayMinutes} / {studySnapshot.goalMinutes}m
                </span>
              </div>
              <div
                className="h-2 min-w-[72px] max-w-[160px] flex-1 overflow-hidden rounded-full bg-[#EFECE5]"
                role="progressbar"
                aria-label="Daily watch goal progress"
                aria-valuemin={0}
                aria-valuemax={studySnapshot.goalMinutes}
                aria-valuenow={Math.min(
                  studySnapshot.todayMinutes,
                  studySnapshot.goalMinutes
                )}
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    studySnapshot.goalMet
                      ? "bg-[#22A06B]"
                      : "bg-gradient-to-r from-[#F4B44E] to-[#DF8B1A]"
                  }`}
                  style={{ width: `${studySnapshot.progressPct}%` }}
                />
              </div>
              <p className="hidden truncate text-[11.5px] font-medium text-[#57492E] md:block">
                <strong className="font-bold text-[#4A340E]">Doo:</strong>{" "}
                {liveMotivation.headline}
              </p>
            </div>
            <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
              <span className="text-[11px] font-medium text-[#57492E] md:hidden">
                {liveMotivation.headline}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8BE] px-2.5 py-0.5 text-[11px] font-bold tabular-nums text-[#8A5106]">
                <Flame className="h-3 w-3 fill-[#F4A128] text-[#C87809]" />
                {studySnapshot.currentStreak}d
              </span>
            </div>
          </div>

          {/* Non-blocking Smart Pause Checkpoint */}
          {activeCheckpoint && (
            <div className="qd-pop flex flex-col items-start justify-between gap-2.5 rounded-2xl border border-[#DF9E32]/60 bg-[#FDF5E3] px-4 py-3 text-xs sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <StudyMascot pose="think" size={46} className="shrink-0" />
                <div>
                  <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                    Smart Pause Checkpoint
                  </p>
                  <p className="mt-0.5 text-[12.5px] font-semibold text-[#2E2616]">
                    {activeCheckpoint.prompt.replace(/`/g, "")}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => {
                    const target = conceptGraph.nodes.find(
                      (n) => n.id === activeCheckpoint.conceptId
                    );
                    playerRef.current?.pause();
                    if (target) setTeachNode(target);
                    setActiveCheckpoint(null);
                  }}
                  className="rounded-full bg-[#141517] px-3.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#2A2C31]"
                >
                  Teach Doo
                </button>
                <button
                  type="button"
                  onClick={() => setActiveCheckpoint(null)}
                  className="rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-[#6B5B3B] hover:text-[#141517]"
                >
                  Skip
                </button>
              </div>
            </div>
          )}

          <DiagnosticCard
            diagnostic={videoDiagnostic}
            onSeekTo={seekToSeconds}
            onDrillWithAi={(promptText) => {
              setAiPrefill(promptText);
              setTab("ai");
              showToast("Prepared weak-spot prompt in Ask AI — hit Send when ready");
            }}
            onOpenQuiz={() => setTab("quiz")}
          />

          <ConceptGraphCard
            graph={conceptGraph}
            videoId={videoId}
            quizAttempts={quizAttempts}
            feynmanMap={feynmanMap}
            aiLabels={aiHotspots.map((h) => ({ seconds: h.seconds, label: h.label }))}
            lockedTeachDoo={!user}
            onSeekTo={seekToSeconds}
            onTeachDoo={(node) => {
              playerRef.current?.pause();
              setTeachNode(node);
            }}
            onAskAboutConcept={(promptText) => {
              setAiPrefill(promptText);
              setTab("ai");
              showToast("Prepared concept prompt in Ask AI — hit Send when ready");
            }}
          />

          {transcriptOpen && (
            <div className="rounded-2xl border border-black/[0.06] bg-white p-3.5 text-xs shadow-2xs">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <p className="font-bold text-[#141517]">
                  Optional Transcript Context (grounds Ask AI &amp; AI Quiz)
                </p>
                <button
                  type="button"
                  onClick={() => setTranscriptOpen(false)}
                  className="text-[11px] font-semibold text-[#666A73] hover:text-[#141517]"
                >
                  Done
                </button>
              </div>
              <textarea
                rows={3}
                value={transcriptContext}
                onChange={(e) => setTranscriptContext(e.target.value)}
                placeholder="Open YouTube's 'Show transcript' panel on the lesson, copy any section you're stuck on, and paste it here (up to 3,500 chars)…"
                className="w-full rounded-xl border border-black/[0.09] bg-[#FAF8F4] px-3 py-2 text-xs leading-relaxed text-[#141517] placeholder:text-[#8E929B] focus:border-[#DF9E32] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          {buddyOpen && (
            <div className="flex flex-col items-start gap-4 rounded-2xl border border-[#E6C584]/50 bg-gradient-to-r from-[#FDF6E6] to-[#FAF8F4] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3.5">
                <StudyMascot
                  pose={timerRunning ? "focus" : focusSeconds === 0 ? "sleep" : "think"}
                  size={84}
                  className="shrink-0"
                />
                <div className="max-w-md">
                  <p className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                    Doo Focus Companion
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#2F3238]">
                    {STUDY_TIPS[tipIdx]}
                  </p>
                  <div className="mt-1 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setTipIdx((i) => (i + 1) % STUDY_TIPS.length)}
                      className="text-[11px] font-semibold text-[#8A6118] underline underline-offset-2"
                    >
                      Another tip
                    </button>
                    <Link
                      href="/focus"
                      className="text-[11px] font-semibold text-[#4A340E] underline underline-offset-2 hover:text-[#141517]"
                    >
                      Full Focus Room →
                    </Link>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                <span className="rounded-xl bg-white px-3 py-1.5 text-sm font-extrabold tabular-nums text-[#141517] shadow-2xs ring-1 ring-black/[0.06]">
                  {formatTimer(focusSeconds)}
                </span>
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="rounded-full bg-[#141517] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2A2C31]"
                >
                  {timerRunning ? "Pause" : "Start"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setFocusSeconds(25 * 60);
                  }}
                  className="rounded-full border border-black/[0.1] bg-white px-3 py-1.5 text-xs font-semibold text-[#3C4048] hover:bg-[#F3EFE6]"
                >
                  Reset
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right: Ask Doo | Notes | Snaps | Quiz Panel */}
        <aside className="flex min-h-[540px] flex-col overflow-hidden rounded-[26px] border border-[#EAE2D2] bg-white shadow-[0_14px_38px_-22px_rgba(32,26,18,0.18)] lg:max-h-[calc(100vh-110px)]">
          <div className="grid grid-cols-4 gap-1 border-b border-black/[0.06] bg-[#FDFBF7] p-2">
            <button
              type="button"
              onClick={() => setTab("ai")}
              className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition sm:text-xs ${
                tab === "ai"
                  ? "bg-gradient-to-b from-[#FCEAC6] to-[#F7DDA8] text-[#3B2A0C] shadow-[0_4px_12px_-6px_rgba(180,128,36,0.45)] ring-1 ring-[#E6C37D]/70"
                  : "text-[#636770] hover:bg-black/[0.03]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#C98216]" />
              <span>Ask Doo</span>
            </button>
            <button
              type="button"
              onClick={() => setTab("notes")}
              className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition sm:text-xs ${
                tab === "notes"
                  ? "bg-[#FCEAC6] text-[#141517]"
                  : "text-[#636770] hover:bg-black/[0.03]"
              }`}
            >
              <NotebookPen className="h-3.5 w-3.5 shrink-0" />
              <span>Notes</span>
              {notes.length > 0 && <span className="hidden sm:inline">({notes.length})</span>}
            </button>
            <button
              type="button"
              onClick={() => setTab("snaps")}
              className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition sm:text-xs ${
                tab === "snaps"
                  ? "bg-[#DCF2EB] text-[#141517]"
                  : "text-[#636770] hover:bg-black/[0.03]"
              }`}
            >
              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-[#156950]" />
              <span>Snaps</span>
              {snapshots.length > 0 && (
                <span className="hidden sm:inline">({snapshots.length})</span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTab("quiz")}
              className={`flex items-center justify-center gap-1 rounded-full py-2 text-[11px] font-bold transition sm:text-xs ${
                tab === "quiz"
                  ? "bg-[#E2EEFC] text-[#141517]"
                  : "text-[#636770] hover:bg-black/[0.03]"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0 text-[#2E62A8]" />
              <span>Quiz</span>
            </button>
          </div>

          {tab === "notes" ? (
            <NotesLibraryPanel
              videoId={videoId}
              videoTitle={resolvedTitle}
              videoChannel={resolvedChannel}
              notes={notes}
              noteInput={noteInput}
              currentTimestampLabel={currentTimestampLabel}
              currentSeconds={liveTime}
              conceptGraph={conceptGraph}
              revisionCards={revisionCards}
              darkMode={darkMode}
              transcriptContext={transcriptContext}
              onNoteInputChange={setNoteInput}
              onAddNote={addNote}
              onDeleteNote={deleteNote}
              onAttachConcept={handleAttachConcept}
              onDismissConceptSuggestion={handleDismissConceptSuggestion}
              onRevisionCardsChange={setRevisionCards}
              onSeekTo={seekToSeconds}
              onAskAboutConcept={(promptText) => {
                setAiPrefill(promptText);
                setTab("ai");
                showToast("Prepared concept prompt in Ask AI — hit Send when ready");
              }}
              onToast={showToast}
            />
          ) : tab === "snaps" ? (
            <SnapshotsPanel
              snapshots={snapshots}
              captureActive={captureActive}
              capturing={capturing}
              onSnap={() => void handleSnapFrame()}
              onStopCapture={handleStopCapture}
              onSeekTo={seekToSeconds}
              onDelete={(id) => void handleDeleteSnapshot(id)}
              onUpdateCaption={(id, cap) => void handleUpdateCaption(id, cap)}
            />
          ) : tab === "quiz" ? (
            <VideoQuizPanel
              videoId={videoId}
              videoTitle={resolvedTitle}
              videoChannel={resolvedChannel}
              videoTrack={activeCourseObj?.track || initialTrack}
              currentSeconds={liveTime}
              transcriptContext={transcriptContext}
              notesSummary={notesSummary}
              onSeekTo={seekToSeconds}
              onScoreRecorded={(score, total) => {
                setLatestQuizScore(`${score}/${total}`);
                notifyDoo(
                  score === total ? "trophy" : score / Math.max(total, 1) >= 0.6 ? "celebrate" : "think",
                  score === total
                    ? `Perfect ${score}/${total}! You really nailed this.`
                    : `Scored ${score}/${total} — want to unpack the missed part together?`
                );
              }}
              onOutcomeRecorded={() => setQuizAttempts(readQuizAttempts())}
              darkMode={darkMode}
            />
          ) : (
            <AskAiPanel
              videoId={videoId}
              videoTitle={resolvedTitle}
              videoChannel={resolvedChannel}
              timestamp={currentTimestampLabel}
              currentSeconds={liveTime}
              activeTopicTitle={activeTopicTitle}
              activeTopicSummary={activeTopicSummary}
              thumbnailUrl={activeTopicThumb}
              transcriptContext={transcriptContext}
              notesSummary={notesSummary}
              lessonContext={dooLessonContext}
              notesCount={notes.length}
              snapsCount={snapshots.length}
              latestQuizScore={latestQuizScore}
              studyEvent={dooStudyEvent}
              onSeekTo={seekToSeconds}
              onQuestionAsked={handleQuestionAsked}
              onSaveAnswerToNotes={handleSaveAiNote}
              darkMode={darkMode}
              prefillQuestion={aiPrefill}
              onPrefillConsumed={() => setAiPrefill(null)}
              onGuestTrialCompleted={() => {
                if (!guestCardDismissed) setShowGuestLoginCard(true);
              }}
            />
          )}
        </aside>
      </main>

      {/* Non-blocking 1-Minute / Post-Trial Google Sign-In Card */}
      {showGuestLoginCard && !user && (
        <div
          role="dialog"
          aria-label="Continue with Google"
          className="qd-pop fixed right-4 bottom-4 z-40 w-[calc(100%-32px)] max-w-[340px] rounded-[24px] border border-[#E6C584]/70 bg-white p-4 shadow-[0_20px_50px_-15px_rgba(20,21,23,0.35)]"
        >
          <div className="flex items-start gap-3">
            <StudyMascot pose="wave" size={62} className="shrink-0" />
            <div className="min-w-0">
              <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#9A6B19]">
                You&apos;re on a roll!
              </p>
              <h2 className="mt-0.5 text-[15px] font-extrabold leading-snug text-[#141517]">
                Save your Concept Map &amp; unlock 5 AI asks
              </h2>
              <p className="mt-1 text-[11.5px] leading-snug text-[#575B63]">
                Sign in with Google to run <strong>Teach Doo X-Rays</strong> and sync your
                daily streak across devices.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={guestSigningIn}
            onClick={() => void handleGuestGoogleSignIn()}
            className="mt-3.5 flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-4 py-2.5 text-[12.5px] font-semibold text-white transition hover:bg-[#2A2C31] disabled:opacity-60"
          >
            <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white">
              <GoogleIcon className="h-3 w-3" />
            </span>
            {guestSigningIn ? "Signing in…" : "Continue with Google"}
          </button>

          {guestSignInErr && (
            <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1 text-[11px] text-red-700">
              {guestSignInErr}
            </p>
          )}

          <div className="mt-2 flex items-center justify-between text-[11px]">
            <Link
              href="/login"
              className="font-semibold text-[#5A5E66] underline underline-offset-2 hover:text-[#141517]"
            >
              Use email instead
            </Link>
            <button
              type="button"
              onClick={() => {
                setShowGuestLoginCard(false);
                setGuestCardDismissed(true);
              }}
              className="font-semibold text-[#7A7E87] hover:text-[#141517]"
            >
              Keep watching
            </button>
          </div>
        </div>
      )}

      {/* Member-Exclusive Feature Sign-In Modal */}
      <MemberGateModal
        open={Boolean(memberGateFeature)}
        featureLabel={memberGateFeature || "Pro Study Tools"}
        onClose={() => setMemberGateFeature(null)}
      />

      {/* Teach Doo — Reverse Feynman Mirror Modal */}
      <TeachDooModal
        open={Boolean(teachNode)}
        node={teachNode}
        videoId={videoId}
        videoTitle={resolvedTitle}
        videoChannel={resolvedChannel}
        transcriptContext={transcriptContext}
        existingXray={teachNode ? feynmanMap[teachNode.id]?.xray ?? null : null}
        darkMode={darkMode}
        onClose={() => setTeachNode(null)}
        onGraded={() => setFeynmanMap(getLatestFeynmanMap(videoId))}
      />
    </div>
  );
}

export default function StudyPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF8F4] text-sm text-[#555961]">
          Loading QuietDesk Study Room...
        </div>
      }
    >
      <StudyRoomContent />
    </Suspense>
  );
}
