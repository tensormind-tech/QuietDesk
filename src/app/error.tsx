"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("QuietDesk page error:", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF8F4] px-5 text-center text-[#141517]">
      <LotusLogo className="h-9 w-12" />
      <h1 className="mt-4 text-[24px] font-extrabold tracking-tight">
        Something hiccuped loading QuietDesk
      </h1>
      <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-[#575B63]">
        {error?.message || "A temporary client error occurred. A fresh reload usually fixes it."}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 rounded-full bg-[#141517] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2A2C31]"
        >
          <RefreshCw className="h-4 w-4" />
          Reload Page
        </button>
        <button
          type="button"
          onClick={() => reset()}
          className="rounded-full border border-black/[0.12] bg-white px-5 py-2.5 text-sm font-semibold text-[#141517] transition hover:bg-[#F3EFE6]"
        >
          Try Again
        </button>
        <Link
          href="/"
          className="rounded-full px-4 py-2.5 text-sm font-semibold text-[#5A5E66] underline underline-offset-2 hover:text-[#141517]"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}
