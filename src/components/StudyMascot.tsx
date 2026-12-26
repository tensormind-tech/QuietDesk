"use client";

import React, { useEffect, useState } from "react";
import { DotLottieReact, type DotLottie } from "@lottiefiles/dotlottie-react";

export type MascotPose =
  | "wave"
  | "study"
  | "think"
  | "celebrate"
  | "key"
  | "focus"
  | "camera"
  | "notes"
  | "listen"
  | "eureka"
  | "sleep"
  | "cheer"
  | "search"
  | "oops"
  | "streak"
  | "trophy";

interface StudyMascotProps {
  pose?: MascotPose;
  size?: number;
  className?: string;
  label?: string;
  imageSrc?: string;
  animated?: boolean;
}

const DEFAULT_POSE_IMAGES: Record<MascotPose, string> = {
  wave: "/images/doo-wave.png",
  key: "/images/doo-key.png",
  study: "/images/doo-study.png",
  focus: "/images/doo-focus.png",
  camera: "/images/doo-study.png",
  notes: "/images/doo-study.png",
  listen: "/images/doo-wave.png",
  eureka: "/images/doo-cheer.png",
  search: "/images/doo-search.png",
  think: "/images/doo-oops.png",
  oops: "/images/doo-oops.png",
  sleep: "/images/doo-focus.png",
  cheer: "/images/doo-cheer.png",
  celebrate: "/images/doo-cheer.png",
  streak: "/images/doo-streak.png",
  trophy: "/images/doo-trophy.png",
};

const DEFAULT_POSE_LOTTIES: Partial<Record<MascotPose, string>> = {
  wave: "/animations/doo-welcome.lottie",
  study: "/animations/doo-studying.lottie",
  focus: "/animations/doo-studying-v1.lottie",
  camera: "/animations/doo-notes.lottie",
  notes: "/animations/doo-notes.lottie",
  listen: "/animations/doo-listening.lottie",
  eureka: "/animations/doo-eureka.lottie",
  search: "/animations/doo-search.lottie",
  think: "/animations/doo-thinking.lottie",
  oops: "/animations/doo-thinking.lottie",
  cheer: "/animations/doo-celebrate.lottie",
  celebrate: "/animations/doo-celebrate.lottie",
  trophy: "/animations/doo-celebrate.lottie",
};

export function StudyMascot({
  pose = "wave",
  size = 148,
  className = "",
  label = "Doo, your QuietDesk study buddy",
  imageSrc,
  animated = true,
}: StudyMascotProps) {
  const [dotLottie, setDotLottie] = useState<DotLottie | null>(null);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const lottieSrc = animated && !imageSrc && size >= 48 ? DEFAULT_POSE_LOTTIES[pose] : undefined;
  const imgSrc = imageSrc || DEFAULT_POSE_IMAGES[pose] || DEFAULT_POSE_IMAGES.wave;

  useEffect(() => {
    if (typeof window === "undefined") return;
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    setFailed(false);
  }, [lottieSrc]);

  useEffect(() => {
    if (!dotLottie) return;
    const onError = () => setFailed(true);
    dotLottie.addEventListener("loadError", onError);
    return () => {
      dotLottie.removeEventListener("loadError", onError);
    };
  }, [dotLottie]);

  if (lottieSrc && !failed && !reducedMotion) {
    return (
      <div
        role="img"
        aria-label={label}
        style={{ width: size, height: size }}
        className={`flex shrink-0 select-none items-center justify-center ${className}`}
      >
        <DotLottieReact
          key={lottieSrc}
          src={lottieSrc}
          loop
          autoplay
          dotLottieRefCallback={(instance) => setDotLottie(instance)}
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <img
      src={imgSrc}
      alt={label}
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className={`qd-mascot-float select-none object-contain ${className}`}
      draggable={false}
    />
  );
}

export const STUDY_TIPS = [
  "Pause every 10 minutes and write one sentence in your own words — passive watching fades fast.",
  "Snap complex code slides or diagrams into your notes so revising takes 2 minutes instead of re-watching.",
  "Try the Feynman trick: explain the concept out loud like you're teaching a friend before clicking next.",
  "Mark the exact timestamps where you got confused — those hotspots make the best pre-exam quiz prompts.",
  "Short daily focus beats weekend cramming: even 25 distraction-free minutes builds real intuition.",
];
