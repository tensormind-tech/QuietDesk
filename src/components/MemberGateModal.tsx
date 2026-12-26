"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Lock, X } from "lucide-react";
import { StudyMascot } from "./StudyMascot";
import { GoogleIcon } from "./GoogleIcon";
import { formatAuthError, useAuth } from "./AuthProvider";

const MEMBER_PERKS = [
  "5 full AI tutor asks with follow-up memory",
  "Teach Doo (Feynman Mirror) voice & text X-Rays",
  "Custom AI Quiz generator from notes & transcripts",
  "Video frame Snap capture & Export .md study packs",
  "Unlimited notes & cloud-synced daily streaks",
];

export function MemberGateModal({
  open,
  featureLabel,
  onClose,
}: {
  open: boolean;
  featureLabel: string;
  onClose: () => void;
}) {
  const { signInWithGoogle } = useAuth();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      setError(null);
      if (!dlg.open) dlg.showModal();
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSigningIn(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="qd-dialog m-auto w-[calc(100%-24px)] max-w-[420px] rounded-[26px] border border-black/[0.08] bg-white p-0 text-[#141517] shadow-2xl"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <StudyMascot pose="key" size={64} className="shrink-0" />
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8BE] px-2.5 py-0.5 text-[10.5px] font-bold text-[#6B4408]">
                <Lock className="h-3 w-3" />
                Free member feature
              </span>
              <h2 className="mt-1 text-[18px] font-extrabold leading-tight tracking-tight text-[#141517]">
                Unlock {featureLabel}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/[0.1] bg-[#FAF8F4] text-[#555961] hover:bg-[#EFECE5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-[12.5px] leading-relaxed text-[#52565E]">
          Sign in free with Google to unlock every QuietDesk study tool and keep your progress
          synced across devices.
        </p>

        <ul className="mt-4 space-y-2 rounded-2xl border border-black/[0.06] bg-[#FAF8F4] p-3.5 text-[12px] font-semibold text-[#2A2D34]">
          {MEMBER_PERKS.map((perk) => (
            <li key={perk} className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1E8E5A]" />
              <span>{perk}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          disabled={signingIn}
          onClick={() => void handleGoogleSignIn()}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-3 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#2A2C31] disabled:opacity-60"
        >
          {signingIn ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white">
              <GoogleIcon className="h-3 w-3" />
            </span>
          )}
          Continue with Google
        </button>

        {error && (
          <p className="mt-2.5 rounded-xl bg-red-50 px-3 py-2 text-[11.5px] text-red-700">
            {error}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between text-[11.5px]">
          <Link
            href="/login"
            onClick={onClose}
            className="font-semibold text-[#5A5E66] underline underline-offset-2 hover:text-[#141517]"
          >
            Use email &amp; password
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="font-semibold text-[#7A7E87] hover:text-[#141517]"
          >
            Maybe later
          </button>
        </div>
      </div>
    </dialog>
  );
}
