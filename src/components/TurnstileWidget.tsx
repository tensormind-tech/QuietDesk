"use client";

import React, { useCallback, useEffect, useImperativeHandle, useRef } from "react";

type TurnstileWidgetId = string;

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      theme?: "light" | "dark" | "auto";
      size?: "normal" | "compact" | "flexible";
      callback: (token: string) => void;
      "expired-callback"?: () => void;
      "error-callback"?: () => void;
    }
  ) => TurnstileWidgetId;
  reset: (widgetId: TurnstileWidgetId) => void;
  remove?: (widgetId: TurnstileWidgetId) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

export interface TurnstileHandle {
  reset: () => void;
}

const TURNSTILE_SCRIPT_ID = "cf-turnstile-api-script";
const TURNSTILE_SCRIPT_SRC =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export const TurnstileWidget = React.forwardRef<
  TurnstileHandle,
  {
    action: string;
    onTokenChange: (token: string) => void;
    size?: "normal" | "compact" | "flexible";
    theme?: "light" | "dark";
    className?: string;
  }
>(function TurnstileWidget(
  { action, onTokenChange, size = "flexible", theme = "light", className = "" },
  ref
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<TurnstileWidgetId | null>(null);
  const callbackRef = useRef(onTokenChange);
  callbackRef.current = onTokenChange;

  const sitekey = process.env.NEXT_PUBLIC_TURNSTILE_SITEKEY || "";

  const renderWidget = useCallback(() => {
    if (!sitekey || !containerRef.current || widgetIdRef.current !== null) return;
    if (typeof window === "undefined" || typeof window.turnstile?.render !== "function") {
      return;
    }
    try {
      containerRef.current.innerHTML = "";
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey,
        action,
        theme,
        size,
        callback: (token) => callbackRef.current(token),
        "expired-callback": () => callbackRef.current(""),
        "error-callback": () => callbackRef.current(""),
      });
    } catch {
      widgetIdRef.current = null;
      callbackRef.current("");
    }
  }, [sitekey, action, size, theme]);

  useEffect(() => {
    if (!sitekey || typeof document === "undefined") return;

    let cancelled = false;
    let pollTimer: number | null = null;

    const tryRender = () => {
      if (cancelled) return;
      if (typeof window.turnstile?.render === "function") {
        renderWidget();
      } else {
        pollTimer = window.setTimeout(tryRender, 150);
      }
    };

    if (!document.getElementById(TURNSTILE_SCRIPT_ID)) {
      const script = document.createElement("script");
      script.id = TURNSTILE_SCRIPT_ID;
      script.src = TURNSTILE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = tryRender;
      script.onerror = () => callbackRef.current("");
      document.head.appendChild(script);
    }

    tryRender();

    return () => {
      cancelled = true;
      if (pollTimer !== null) window.clearTimeout(pollTimer);
      if (widgetIdRef.current !== null && typeof window.turnstile?.remove === "function") {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {}
      }
      widgetIdRef.current = null;
    };
  }, [sitekey, renderWidget]);

  useImperativeHandle(ref, () => ({
    reset() {
      callbackRef.current("");
      if (widgetIdRef.current !== null && typeof window.turnstile?.reset === "function") {
        try {
          window.turnstile.reset(widgetIdRef.current);
        } catch {}
      }
    },
  }));

  if (!sitekey) return null;

  return <div ref={containerRef} className={className} />;
});
