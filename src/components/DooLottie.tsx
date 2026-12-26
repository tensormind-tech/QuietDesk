"use client";

import React, { useEffect, useState } from "react";
import { DotLottieReact, type DotLottie } from "@lottiefiles/dotlottie-react";

const V2_SRC = "/animations/doo-studying.lottie";
const V1_SRC = "/animations/doo-studying-v1.lottie";
const V2_DURATION_MS = 10_000;

export function DooLottie({
  playing = true,
  speed = 1,
  className = "",
  label = "Doo, your quiet baby owl study companion, reading and writing at a desk",
}: {
  playing?: boolean;
  speed?: number;
  className?: string;
  label?: string;
}) {
  const [activeVersion, setActiveVersion] = useState<"v2" | "v1">("v2");
  const [dotLottie, setDotLottie] = useState<DotLottie | null>(null);
  const [failed, setFailed] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // First show v2 of Doo for 10 seconds, then smoothly switch to v1
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setActiveVersion("v1");
    }, V2_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!dotLottie) return;
    const onError = () => setFailed(true);
    dotLottie.addEventListener("loadError", onError);
    return () => {
      dotLottie.removeEventListener("loadError", onError);
    };
  }, [dotLottie]);

  useEffect(() => {
    if (!dotLottie) return;
    try {
      dotLottie.setSpeed(speed);
      if (playing && !reducedMotion) {
        dotLottie.play();
      } else {
        dotLottie.pause();
      }
    } catch {}
  }, [dotLottie, playing, speed, reducedMotion, activeVersion]);

  if (failed) {
    return (
      <img
        src="/images/doo-study.png"
        alt={label}
        className={`h-full w-full object-contain ${className}`}
      />
    );
  }

  const activeSrc = activeVersion === "v2" ? V2_SRC : V1_SRC;

  return (
    <div
      role="img"
      aria-label={label}
      data-doo-version={activeVersion}
      className={`flex items-center justify-center transition-opacity duration-500 ${className}`}
    >
      <DotLottieReact
        key={activeVersion}
        src={activeSrc}
        loop
        autoplay={playing && !reducedMotion}
        speed={speed}
        dotLottieRefCallback={(instance) => setDotLottie(instance)}
        className="h-full w-full"
      />
    </div>
  );
}
