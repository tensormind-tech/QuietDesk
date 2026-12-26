import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { LotusLogo } from "@/components/LotusLogo";
import { SiteFooter } from "@/components/SiteFooter";
import { ContactForm } from "@/components/ContactForm";
import { StudyMascot } from "@/components/StudyMascot";

export const metadata: Metadata = {
  title: "Contact Developer — QuietDesk",
  description:
    "Send feedback, report an issue, suggest features, or contact the developer for video creator and copyright requests on QuietDesk.",
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F4] text-[#141517]">
      <header className="border-b border-black/[0.06] bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1000px] items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="flex items-center gap-2 font-bold text-[#141517]">
            <LotusLogo className="h-6 w-7" />
            <span className="text-[18px] tracking-tight">QuietDesk</span>
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-4 py-1.5 text-xs font-semibold text-[#141517] transition hover:bg-[#F3F0E8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[820px] flex-1 px-5 py-12 sm:px-8">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <span className="qd-amber-badge inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-[12px] font-semibold text-[#47310B]">
              <Mail className="h-3.5 w-3.5 text-[#C98216]" />
              Direct Developer Inbox
            </span>

            <h1 className="mt-4 text-[34px] font-extrabold tracking-[-0.03em] text-[#141517] sm:text-[42px]">
              Contact the Developer
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[#4F535C]">
              Share feedback, report a bug, suggest a lesson, or reach out regarding creator
              attribution or copyright requests. Every message goes directly to the builder
              behind QuietDesk.
            </p>
          </div>

          <StudyMascot pose="wave" size={112} className="shrink-0" />
        </div>

        <div className="mt-8">
          <ContactForm />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
