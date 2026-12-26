"use client";

import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from "lucide-react";

export interface HotspotMarker {
  id: string;
  seconds: number;
  label: string;
  kind: "note" | "ai" | "snap";
}

export interface YouTubePlayerHandle {
  getCurrentTime: () => number;
  getDuration: () => number;
  seekTo: (seconds: number, autoPlay?: boolean) => void;
  pause: () => void;
  play: () => void;
  getPlayerElement: () => HTMLDivElement | null;
}

interface YTPlayerInstance {
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState?: () => number;
  getVideoLoadedFraction?: () => number;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  pauseVideo: () => void;
  playVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  setPlaybackRate: (rate: number) => void;
  loadVideoById: (videoId: string) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement,
    config: {
      host?: string;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState?: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export function formatTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function parseTimestampToSeconds(value: string): number {
  const parts = value
    .trim()
    .split(":")
    .map((n) => Number(n));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 3) return Math.floor(parts[0] * 3600 + parts[1] * 60 + parts[2]);
  if (parts.length === 2) return Math.floor(parts[0] * 60 + parts[1]);
  if (parts.length === 1) return Math.floor(parts[0]);
  return 0;
}

const YT_SCRIPT_ID = "quietdesk-yt-iframe-api";
const PLAYBACK_RATES = [1, 1.25, 1.5, 2] as const;

function loadYouTubeApi(): Promise<YTNamespace> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return;
    if (window.YT && typeof window.YT.Player === "function") {
      resolve(window.YT);
      return;
    }

    let resolved = false;
    const finish = () => {
      if (resolved) return;
      if (window.YT && typeof window.YT.Player === "function") {
        resolved = true;
        resolve(window.YT);
      }
    };

    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevReady?.();
      finish();
    };

    if (!document.getElementById(YT_SCRIPT_ID)) {
      const tag = document.createElement("script");
      tag.id = YT_SCRIPT_ID;
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      document.head.appendChild(tag);
    }

    // Fallback check in case the script finished loading before handler attached
    const checkId = window.setInterval(() => {
      if (resolved) {
        window.clearInterval(checkId);
        return;
      }
      if (window.YT && typeof window.YT.Player === "function") {
        window.clearInterval(checkId);
        finish();
      }
    }, 120);
    window.setTimeout(() => window.clearInterval(checkId), 15_000);
  });
}

export const YouTubeStudyPlayer = React.forwardRef<
  YouTubePlayerHandle,
  {
    videoId: string;
    hotspots: HotspotMarker[];
    onTimeUpdate?: (seconds: number, duration: number) => void;
    onPlayingTick?: (secondsDelta: number) => void;
    onHotspotClick?: (marker: HotspotMarker) => void;
  }
>(function YouTubeStudyPlayer(
  { videoId, hotspots, onTimeUpdate, onPlayingTick, onHotspotClick },
  ref
) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const scrubRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const readyRef = useRef(false);
  const isPlayingRef = useRef(false);
  const loadedVideoRef = useRef(videoId);
  const durationRef = useRef(0);
  const currentTimeRef = useRef(0);
  const draggingRef = useRef(false);
  const seekLockRef = useRef<{ target: number; until: number } | null>(null);
  const timeCbRef = useRef(onTimeUpdate);
  timeCbRef.current = onTimeUpdate;
  const playTickCbRef = useRef(onPlayingTick);
  playTickCbRef.current = onPlayingTick;

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPct, setBufferedPct] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [rateIndex, setRateIndex] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ pct: number; seconds: number } | null>(null);

  const applyLiveTime = useCallback((rawCur: number, rawDur?: number) => {
    if (typeof rawDur === "number" && Number.isFinite(rawDur) && rawDur > 0) {
      durationRef.current = rawDur;
      setDuration(rawDur);
    }
    if (!Number.isFinite(rawCur) || rawCur < 0) return;

    // Never let stale poller frames overwrite active drag or just-issued seek
    if (draggingRef.current) return;
    if (seekLockRef.current) {
      const lock = seekLockRef.current;
      const arrived = Math.abs(rawCur - lock.target) <= 2.5;
      if (!arrived && Date.now() < lock.until) {
        return;
      }
      seekLockRef.current = null;
    }

    currentTimeRef.current = rawCur;
    setCurrentTime(rawCur);
    timeCbRef.current?.(rawCur, durationRef.current);
  }, []);

  const commitSeek = useCallback(
    (targetSeconds: number, autoPlay = false) => {
      const dur = durationRef.current || playerRef.current?.getDuration() || 0;
      const clamped = Math.max(0, dur > 0 ? Math.min(dur, targetSeconds) : targetSeconds);
      seekLockRef.current = { target: clamped, until: Date.now() + 1400 };
      currentTimeRef.current = clamped;
      setCurrentTime(clamped);
      timeCbRef.current?.(clamped, dur);

      if (playerRef.current && readyRef.current) {
        try {
          playerRef.current.seekTo(clamped, true);
          if (autoPlay) {
            playerRef.current.playVideo();
          }
        } catch {}
      }
    },
    []
  );

  const togglePlay = useCallback(() => {
    if (!readyRef.current || !playerRef.current) return;
    try {
      const state = playerRef.current.getPlayerState?.();
      if (state === 1 || isPlayingRef.current) {
        playerRef.current.pauseVideo();
      } else {
        playerRef.current.playVideo();
      }
    } catch {}
  }, []);

  const skipBy = useCallback(
    (delta: number) => {
      const cur = currentTimeRef.current || playerRef.current?.getCurrentTime() || 0;
      commitSeek(cur + delta, false);
    },
    [commitSeek]
  );

  const toggleMute = useCallback(() => {
    if (!readyRef.current || !playerRef.current) return;
    try {
      if (playerRef.current.isMuted()) {
        playerRef.current.unMute();
        setIsMuted(false);
      } else {
        playerRef.current.mute();
        setIsMuted(true);
      }
    } catch {}
  }, []);

  const cycleRate = useCallback(() => {
    const nextIdx = (rateIndex + 1) % PLAYBACK_RATES.length;
    setRateIndex(nextIdx);
    try {
      playerRef.current?.setPlaybackRate(PLAYBACK_RATES[nextIdx]);
    } catch {}
  }, [rateIndex]);

  const toggleFullscreen = useCallback(() => {
    const target = wrapperRef.current;
    if (!target) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      target.requestFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Listen directly to YouTube iframe postMessage infoDelivery events for instant smooth sync
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (
        event.origin !== "https://www.youtube-nocookie.com" &&
        event.origin !== "https://www.youtube.com"
      ) {
        return;
      }
      let data: unknown = event.data;
      if (typeof data === "string") {
        try {
          data = JSON.parse(data);
        } catch {
          return;
        }
      }
      if (!data || typeof data !== "object") return;
      const msg = data as {
        event?: string;
        info?: {
          currentTime?: number;
          duration?: number;
          playerState?: number;
          videoLoadedFraction?: number;
          muted?: boolean;
        };
      };
      if (!msg.info || typeof msg.info !== "object") return;

      if (typeof msg.info.playerState === "number") {
        const playing = msg.info.playerState === 1;
        isPlayingRef.current = playing;
        setIsPlaying(playing);
      }
      if (typeof msg.info.muted === "boolean") {
        setIsMuted(msg.info.muted);
      }
      if (typeof msg.info.videoLoadedFraction === "number") {
        setBufferedPct(
          Math.min(100, Math.max(0, msg.info.videoLoadedFraction * 100))
        );
      }
      if (
        typeof msg.info.currentTime === "number" ||
        typeof msg.info.duration === "number"
      ) {
        applyLiveTime(
          typeof msg.info.currentTime === "number"
            ? msg.info.currentTime
            : currentTimeRef.current,
          msg.info.duration
        );
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [applyLiveTime]);

  // Keyboard controls owned cleanly by QuietDesk (since disablekb=1 hides YouTube shortcuts)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        skipBy(-10);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        skipBy(10);
      } else if (e.key === "m" || e.key === "M") {
        toggleMute();
      } else if (e.key === "f" || e.key === "F") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, skipBy, toggleMute, toggleFullscreen]);

  useEffect(() => {
    let cancelled = false;
    let pollId: number | null = null;

    loadYouTubeApi().then((YT) => {
      if (cancelled || !hostRef.current) return;

      hostRef.current.innerHTML = "";
      const mountEl = document.createElement("div");
      mountEl.style.width = "100%";
      mountEl.style.height = "100%";
      hostRef.current.appendChild(mountEl);

      try {
        playerRef.current = new YT.Player(mountEl, {
          host: "https://www.youtube-nocookie.com",
          videoId: loadedVideoRef.current,
          playerVars: {
            enablejsapi: 1,
            origin: window.location.origin,
            controls: 0, // Hide YouTube's built-in on-video controls/timeline
            disablekb: 1, // Let QuietDesk handle keyboard controls cleanly
            fs: 0, // Use QuietDesk's fullscreen button so custom bar stays visible
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            iv_load_policy: 3,
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              readyRef.current = true;
              setIsReady(true);
              try {
                const dur = playerRef.current?.getDuration() || 0;
                const cur = playerRef.current?.getCurrentTime() || 0;
                const state = playerRef.current?.getPlayerState?.();
                const playing = state === 1;
                isPlayingRef.current = playing;
                setIsPlaying(playing);
                setIsMuted(Boolean(playerRef.current?.isMuted()));
                applyLiveTime(cur, dur);
              } catch {}
            },
            onStateChange: (e) => {
              if (cancelled) return;
              const playing = e.data === 1;
              isPlayingRef.current = playing;
              setIsPlaying(playing);
              try {
                const dur = playerRef.current?.getDuration() || 0;
                const cur = playerRef.current?.getCurrentTime() || 0;
                applyLiveTime(cur, dur);
              } catch {}
            },
          },
        });
      } catch {
        readyRef.current = false;
      }

      let lastTickAt = Date.now();
      pollId = window.setInterval(() => {
        if (!readyRef.current || !playerRef.current) return;
        const now = Date.now();
        const elapsedSec = Math.round((now - lastTickAt) / 1000);
        if (elapsedSec >= 1) {
          lastTickAt = now;
          try {
            const st = playerRef.current.getPlayerState?.();
            if (typeof st === "number") {
              const p = st === 1;
              if (p !== isPlayingRef.current) {
                isPlayingRef.current = p;
                setIsPlaying(p);
              }
            }
          } catch {}
          if (
            isPlayingRef.current &&
            document.visibilityState === "visible" &&
            elapsedSec <= 3
          ) {
            playTickCbRef.current?.(elapsedSec);
          }
        }
        try {
          const cur = playerRef.current.getCurrentTime();
          const dur = playerRef.current.getDuration();
          const frac = playerRef.current.getVideoLoadedFraction?.();
          if (typeof frac === "number" && Number.isFinite(frac)) {
            setBufferedPct(Math.min(100, Math.max(0, frac * 100)));
          }
          if (typeof cur === "number" || typeof dur === "number") {
            applyLiveTime(cur || 0, dur);
          }
        } catch {}
      }, 300);
    });

    return () => {
      cancelled = true;
      readyRef.current = false;
      if (pollId !== null) window.clearInterval(pollId);
      try {
        playerRef.current?.destroy();
      } catch {}
      playerRef.current = null;
    };
  }, [applyLiveTime]);

  // Switch videos smoothly without destroying the player instance
  useEffect(() => {
    if (videoId === loadedVideoRef.current) return;
    loadedVideoRef.current = videoId;
    isPlayingRef.current = false;
    seekLockRef.current = null;
    currentTimeRef.current = 0;
    durationRef.current = 0;
    setCurrentTime(0);
    setDuration(0);
    setBufferedPct(0);
    setIsPlaying(false);
    if (readyRef.current && playerRef.current) {
      try {
        playerRef.current.loadVideoById(videoId);
      } catch {}
    }
  }, [videoId]);

  useImperativeHandle(ref, () => ({
    getCurrentTime: () => {
      try {
        return playerRef.current?.getCurrentTime() || currentTimeRef.current;
      } catch {
        return currentTimeRef.current;
      }
    },
    getDuration: () => {
      try {
        return playerRef.current?.getDuration() || durationRef.current;
      } catch {
        return durationRef.current;
      }
    },
    seekTo: (seconds: number, autoPlay = true) => {
      commitSeek(seconds, autoPlay);
    },
    pause: () => {
      try {
        playerRef.current?.pauseVideo();
      } catch {}
    },
    play: () => {
      try {
        playerRef.current?.playVideo();
      } catch {}
    },
    getPlayerElement: () => containerRef.current,
  }));

  const getRatioFromClientX = (clientX: number) => {
    const el = scrubRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    return Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(rect.width, 1)));
  };

  const handleScrubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (durationRef.current <= 0) return;
    e.preventDefault();
    draggingRef.current = true;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    const ratio = getRatioFromClientX(e.clientX);
    const target = ratio * durationRef.current;
    currentTimeRef.current = target;
    setCurrentTime(target);
    setHoverInfo({ pct: ratio * 100, seconds: target });
  };

  const handleScrubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (durationRef.current <= 0) return;
    const ratio = getRatioFromClientX(e.clientX);
    const target = ratio * durationRef.current;
    setHoverInfo({ pct: ratio * 100, seconds: target });
    if (draggingRef.current) {
      currentTimeRef.current = target;
      setCurrentTime(target);
    }
  };

  const handleScrubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
    const ratio = getRatioFromClientX(e.clientX);
    const target = ratio * durationRef.current;
    commitSeek(target, false);
  };

  const handleScrubKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (durationRef.current <= 0) return;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      skipBy(-5);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      skipBy(5);
    } else if (e.key === "Home") {
      e.preventDefault();
      commitSeek(0, false);
    } else if (e.key === "End") {
      e.preventDefault();
      commitSeek(durationRef.current, false);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      ref={wrapperRef}
      className={`flex flex-col gap-2 ${
        isFullscreen ? "justify-center bg-[#0F1116] p-4" : ""
      }`}
    >
      {/* Pure Video Box (YouTube built-in controls hidden via controls=0) */}
      <div
        ref={containerRef}
        className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#14161D] shadow-md ring-1 ring-black/10"
      >
        <div ref={hostRef} className="h-full w-full" />
        {!isReady && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#14161D] text-xs font-medium text-white/70">
            Loading distraction-free player…
          </div>
        )}
      </div>

      {/* Unified QuietDesk Control & Confusion Hotspot Timeline Bar */}
      <div className="rounded-xl border border-black/[0.06] bg-white px-3.5 py-2.5 shadow-2xs">
        {/* Interactive Timeline Scrubber (click or drag anywhere) + Hotspot Dots */}
        <div
          ref={scrubRef}
          className="group relative mb-2.5 flex h-5 w-full cursor-pointer touch-none select-none items-center"
          role="slider"
          aria-label="Lesson progress with confusion hotspots"
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration || 100)}
          aria-valuenow={Math.floor(currentTime)}
          aria-valuetext={formatTimestamp(currentTime)}
          tabIndex={0}
          onPointerDown={handleScrubPointerDown}
          onPointerMove={handleScrubPointerMove}
          onPointerUp={handleScrubPointerUp}
          onPointerCancel={handleScrubPointerUp}
          onPointerLeave={() => {
            if (!draggingRef.current) setHoverInfo(null);
          }}
          onKeyDown={handleScrubKeyDown}
        >
          {/* Hover Timestamp Preview Tooltip */}
          {hoverInfo && duration > 0 && (
            <div
              className="pointer-events-none absolute -top-7 z-30 -translate-x-1/2 rounded-md bg-[#141517] px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-white shadow-md"
              style={{ left: `${Math.min(96, Math.max(4, hoverInfo.pct))}%` }}
            >
              {formatTimestamp(hoverInfo.seconds)}
            </div>
          )}

          {/* Track Background + Buffered + Active Fill */}
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#EFECE5] transition-[height] duration-150 group-hover:h-2.5">
            {bufferedPct > 0 && (
              <div
                className="absolute inset-y-0 left-0 rounded-full bg-[#DED8CA]"
                style={{ width: `${bufferedPct}%` }}
              />
            )}
            <div
              className={`absolute inset-y-0 left-0 rounded-full bg-[#DF9E32] ${
                isDragging ? "" : "transition-[width] duration-150"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>

          {/* Draggable Scrubber Thumb */}
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 z-10 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#141517] shadow-sm ring-2 ring-white transition-transform duration-150 ${
              isDragging ? "scale-125" : "scale-95 group-hover:scale-110"
            }`}
            style={{ left: `${progressPct}%` }}
          />

          {/* Confusion Hotspot Dots */}
          {duration > 0 &&
            hotspots.map((marker) => {
              const pct = Math.min(99, Math.max(1, (marker.seconds / duration) * 100));
              return (
                <button
                  key={marker.id}
                  type="button"
                  title={`${formatTimestamp(marker.seconds)} · ${marker.label}`}
                  aria-label={`Jump to ${formatTimestamp(marker.seconds)}: ${marker.label}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    commitSeek(marker.seconds, true);
                    onHotspotClick?.(marker);
                  }}
                  className={`absolute top-1/2 z-20 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white transition hover:scale-125 ${
                    marker.kind === "ai"
                      ? "bg-[#3A78C9]"
                      : marker.kind === "snap"
                        ? "bg-[#1C9B76]"
                        : "bg-[#DF9E32]"
                  }`}
                  style={{ left: `${pct}%` }}
                />
              );
            })}
        </div>

        {/* Custom Transport Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? "Pause video" : "Play video"}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#141517] text-white transition hover:bg-[#2A2C31]"
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-white" />
              ) : (
                <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />
              )}
            </button>

            <button
              type="button"
              onClick={() => skipBy(-10)}
              aria-label="Back 10 seconds"
              title="Back 10s (←)"
              className="flex h-7 items-center gap-0.5 rounded-full px-2 text-[11px] font-semibold text-[#4A4E57] transition hover:bg-[#F3EFE6] hover:text-[#141517]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              10
            </button>

            <button
              type="button"
              onClick={() => skipBy(10)}
              aria-label="Forward 10 seconds"
              title="Forward 10s (→)"
              className="flex h-7 items-center gap-0.5 rounded-full px-2 text-[11px] font-semibold text-[#4A4E57] transition hover:bg-[#F3EFE6] hover:text-[#141517]"
            >
              10
              <RotateCw className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute" : "Mute"}
              title="Mute (M)"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#4A4E57] transition hover:bg-[#F3EFE6] hover:text-[#141517]"
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <span className="pl-1 text-[11.5px] font-semibold tabular-nums text-[#141517]">
              {formatTimestamp(currentTime)}
              <span className="font-normal text-[#7E828C]">
                {" "}
                / {duration > 0 ? formatTimestamp(duration) : "--:--"}
              </span>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2.5 text-[10.5px] text-[#636770] sm:flex">
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#DF9E32]" aria-hidden="true" />
                Notes
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#1C9B76]" aria-hidden="true" />
                Snaps
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#3A78C9]" aria-hidden="true" />
                AI
              </span>
            </div>

            <button
              type="button"
              onClick={cycleRate}
              aria-label="Change playback speed"
              title="Playback speed"
              className="rounded-full border border-black/[0.08] bg-[#FAF8F4] px-2.5 py-1 text-[11px] font-bold tabular-nums text-[#141517] transition hover:bg-[#FCE8BE]"
            >
              {PLAYBACK_RATES[rateIndex]}×
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              title="Fullscreen (F)"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#4A4E57] transition hover:bg-[#F3EFE6] hover:text-[#141517]"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});