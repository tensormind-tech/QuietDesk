"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, Clock, Download, Maximize2, Trash2, X } from "lucide-react";
import { StudyMascot } from "./StudyMascot";
import type { VideoSnapshot } from "@/lib/snapshotStore";

export function SnapshotsPanel({
  snapshots,
  captureActive,
  capturing,
  onSnap,
  onStopCapture,
  onSeekTo,
  onDelete,
  onUpdateCaption,
}: {
  snapshots: VideoSnapshot[];
  captureActive: boolean;
  capturing: boolean;
  onSnap: () => void;
  onStopCapture: () => void;
  onSeekTo: (seconds: number) => void;
  onDelete: (id: string) => void;
  onUpdateCaption: (id: string, caption: string) => void;
}) {
  const [preview, setPreview] = useState<VideoSnapshot | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (preview) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [preview]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) setPreview(null);
      pressedOutside = false;
    };
    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const downloadSnap = (snap: VideoSnapshot) => {
    const a = document.createElement("a");
    a.href = snap.dataUrl;
    a.download = `quietdesk-${snap.videoId}-${snap.timestamp.replace(/:/g, "-")}.webp`;
    a.click();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={capturing}
          onClick={onSnap}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#141517] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2A2C31] disabled:opacity-60"
        >
          <Camera className="h-3.5 w-3.5" />
          {capturing
            ? "Snapping…"
            : captureActive
              ? "Snap Current Frame"
              : "Enable & Snap Frame"}
        </button>

        {captureActive && (
          <button
            type="button"
            onClick={onStopCapture}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 transition hover:bg-emerald-100"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            Stop sharing
          </button>
        )}
      </div>

      <div className="qd-slim-scroll flex-1 space-y-3 overflow-y-auto">
        {snapshots.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-black/10 bg-[#FAF8F4] p-5 text-center text-xs text-[#6B6F78]">
            <StudyMascot pose="camera" size={104} className="mb-2" />
            <p className="font-bold text-[#141517]">Snap any slide or code frame</p>
            <p className="mt-1 max-w-[240px] leading-relaxed">
              Click <strong>Enable &amp; Snap Frame</strong> to share this tab once and crop
              just the player — or press{" "}
              <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold ring-1 ring-black/10">
                Ctrl+V
              </kbd>{" "}
              to paste any screenshot.
            </p>
          </div>
        ) : (
          snapshots.map((snap) => (
            <article
              key={snap.id}
              className="overflow-hidden rounded-2xl border border-black/[0.06] bg-[#FAF8F4] shadow-2xs"
            >
              <div className="group relative aspect-video w-full overflow-hidden bg-[#14161D]">
                <img
                  src={snap.dataUrl}
                  alt={snap.caption || `Video snapshot at ${snap.timestamp}`}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setPreview(snap)}
                  aria-label={`Zoom snapshot from ${snap.timestamp}`}
                  className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/65 text-white opacity-0 backdrop-blur-xs transition group-hover:opacity-100 hover:bg-black/85"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-2 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onSeekTo(snap.seconds)}
                    title={`Jump video to ${snap.timestamp}`}
                    className="inline-flex items-center gap-1 rounded-full bg-[#DCF2EB] px-2 py-0.5 text-[10.5px] font-bold tabular-nums text-[#156950] transition hover:bg-[#C6EAE0]"
                  >
                    <Clock className="h-2.5 w-2.5" />
                    {snap.timestamp}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => downloadSnap(snap)}
                      aria-label="Download snapshot"
                      className="rounded p-1 text-[#787C86] transition hover:bg-black/[0.06] hover:text-[#141517]"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(snap.id)}
                      aria-label="Delete snapshot"
                      className="rounded p-1 text-[#787C86] transition hover:bg-black/[0.06] hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  type="text"
                  defaultValue={snap.caption}
                  onBlur={(e) => onUpdateCaption(snap.id, e.target.value.trim())}
                  placeholder="Add a quick caption…"
                  aria-label="Snapshot caption"
                  className="w-full rounded-lg border border-black/[0.06] bg-white px-2.5 py-1.5 text-[11.5px] text-[#25282E] placeholder:text-[#91959E] focus:border-[#DF9E32] focus:outline-none"
                />
              </div>
            </article>
          ))
        )}
      </div>

      {/* Native Accessible Lightbox */}
      <dialog
        ref={dialogRef}
        {...({ closedby: "any" } as Record<string, string>)}
        aria-label="Snapshot preview"
        onClose={() => setPreview(null)}
        className="qd-dialog m-auto w-[min(92vw,960px)] rounded-3xl border border-black/10 bg-[#141517] p-3 text-white shadow-2xl"
      >
        {preview && (
          <div>
            <div className="mb-2 flex items-center justify-between px-1">
              <button
                type="button"
                onClick={() => {
                  onSeekTo(preview.seconds);
                  setPreview(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#DCF2EB] px-3 py-1 text-xs font-bold tabular-nums text-[#156950]"
              >
                <Clock className="h-3 w-3" />
                Jump to {preview.timestamp}
              </button>
              <button
                type="button"
                onClick={() => setPreview(null)}
                aria-label="Close preview"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img
              src={preview.dataUrl}
              alt={preview.caption || `Snapshot at ${preview.timestamp}`}
              className="max-h-[75vh] w-full rounded-2xl object-contain"
            />
            {preview.caption && (
              <p className="mt-2 px-1 text-center text-xs text-white/80">{preview.caption}</p>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
