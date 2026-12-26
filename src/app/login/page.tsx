"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Info, Loader2, Lock, Mail, User as UserIcon } from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { GoogleIcon } from "@/components/GoogleIcon";
import { StudyMascot } from "@/components/StudyMascot";
import { formatAuthError, useAuth } from "@/components/AuthProvider";
import { fetchUserOnboardingPrefs } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const { user, isConfigured, signInWithGoogle, signInWithEmail, signUpWithEmail, signOutUser } =
    useAuth();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const routeAfterAuth = async (uid: string) => {
    const prefs = await fetchUserOnboardingPrefs(uid);
    if (prefs && prefs.topics.length > 0) {
      router.push("/feed");
    } else {
      router.push("/onboarding");
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const signedIn = await signInWithGoogle();
      await routeAfterAuth(signedIn.uid);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedIn =
        mode === "signin"
          ? await signInWithEmail(email, password)
          : await signUpWithEmail(name, email, password);
      await routeAfterAuth(signedIn.uid);
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-clip bg-[#FAF8F4] px-4 py-10 text-[#141517]">
      <img
        src="/images/onboarding-mountains.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-56 w-full object-cover object-bottom opacity-65 mix-blend-multiply sm:h-72"
      />

      <div className="relative z-10 w-full max-w-[440px] rounded-[30px] border border-black/[0.06] bg-[#FCFBF8]/95 p-7 shadow-[0_24px_60px_-24px_rgba(24,22,18,0.2)] backdrop-blur-md sm:p-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-[#141517]">
            <LotusLogo className="h-6 w-8" />
            <span className="text-[19px] font-bold tracking-[-0.02em]">QuietDesk</span>
          </Link>
          <Link
            href="/onboarding"
            className="text-[12.5px] font-semibold text-[#5A5E66] transition hover:text-[#141517]"
          >
            Continue as guest →
          </Link>
        </div>

        {user ? (
          <div className="mt-7 text-center">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="mx-auto h-16 w-16 rounded-full object-cover ring-4 ring-[#FCE8BE]"
              />
            ) : (
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#FCE8BE] text-xl font-bold text-[#141517]">
                {(user.displayName || user.email || "U").charAt(0).toUpperCase()}
              </div>
            )}
            <h1 className="mt-3 text-[24px] font-extrabold tracking-tight">
              Welcome back{user.displayName ? `, ${user.displayName.split(" ")[0]}` : ""}!
            </h1>
            <p className="mt-1 text-sm text-[#575B63]">{user.email}</p>
            <div className="mt-6 flex flex-col gap-2.5">
              <Link
                href="/feed"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#141517] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2B2D33]"
              >
                Open My Feed
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/onboarding"
                className="inline-flex items-center justify-center gap-2 rounded-full border border-black/[0.1] bg-white px-5 py-3 text-sm font-semibold text-[#141517] transition hover:bg-[#F3F0E8]"
              >
                Edit Topics &amp; Level
              </Link>
              <button
                type="button"
                onClick={() => signOutUser()}
                className="mt-1 text-xs font-semibold text-[#666A73] underline underline-offset-2 transition hover:text-[#141517]"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-[#E6C584]/40 bg-[#FDF5E3]/80 px-3 py-2.5">
              <StudyMascot pose="key" size={72} className="shrink-0" />
              <p className="text-[12.5px] leading-snug text-[#46423B]">
                <strong className="text-[#141517]">Doo says hi!</strong> Sign in once so your
                tracks, saved lessons, and daily goal stay synced.
              </p>
            </div>
            <h1 className="mt-5 text-[28px] font-extrabold tracking-[-0.03em] text-[#141517]">
              {mode === "signin" ? "Sign in to QuietDesk" : "Create your desk"}
            </h1>
            <p className="mt-1.5 text-[14px] text-[#555961]">
              {mode === "signin"
                ? "Continue with Google to open your personalized learning feed."
                : "Save your learning topics, level, and bookmarks across devices."}
            </p>

            {!isConfigured && (
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#DF9E32]/30 bg-[#FDF3DC] p-3.5 text-[12px] leading-relaxed text-[#593E12]">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C98216]" />
                <span>
                  Firebase keys aren&apos;t connected yet. You can still{" "}
                  <Link href="/onboarding" className="font-bold underline">
                    try onboarding as a guest
                  </Link>
                  .
                </span>
              </div>
            )}

            {/* Google Sign-In */}
            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogle}
              className="mt-5 flex w-full items-center justify-center gap-2.5 rounded-full border border-black/[0.12] bg-white px-5 py-3.5 text-[14.5px] font-semibold text-[#141517] shadow-sm transition hover:bg-[#F5F2EB] disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-[11.5px] font-medium text-[#80848D]">
              <span className="h-px flex-1 bg-black/[0.08]" />
              or use email
              <span className="h-px flex-1 bg-black/[0.08]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "signup" && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-black/[0.1] bg-white px-3.5 py-2.5 focus-within:border-[#DF9E32] focus-within:ring-2 focus-within:ring-[#FCE8BE]">
                  <UserIcon className="h-4 w-4 shrink-0 text-[#868A93]" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    aria-label="Full name"
                    className="w-full min-w-0 bg-transparent text-sm text-[#141517] placeholder:text-[#8E929B] focus:outline-none"
                  />
                </div>
              )}

              <div className="flex items-center gap-2.5 rounded-2xl border border-black/[0.1] bg-white px-3.5 py-2.5 focus-within:border-[#DF9E32] focus-within:ring-2 focus-within:ring-[#FCE8BE]">
                <Mail className="h-4 w-4 shrink-0 text-[#868A93]" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address"
                  className="w-full min-w-0 bg-transparent text-sm text-[#141517] placeholder:text-[#8E929B] focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2.5 rounded-2xl border border-black/[0.1] bg-white px-3.5 py-2.5 focus-within:border-[#DF9E32] focus-within:ring-2 focus-within:ring-[#FCE8BE]">
                <Lock className="h-4 w-4 shrink-0 text-[#868A93]" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min. 6 characters)"
                  aria-label="Password"
                  className="w-full min-w-0 bg-transparent text-sm text-[#141517] placeholder:text-[#8E929B] focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-[12px] font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#141517] py-3 text-[14.5px] font-semibold text-white shadow-sm transition hover:bg-[#2A2C31] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === "signin" ? "Sign In" : "Create Account"}
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <p className="mt-5 text-center text-[13px] text-[#575B63]">
              {mode === "signin" ? "New to QuietDesk? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === "signin" ? "signup" : "signin");
                  setError(null);
                }}
                className="font-bold text-[#141517] underline decoration-[#E5AE4E] underline-offset-2"
              >
                {mode === "signin" ? "Create account" : "Sign in"}
              </button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
