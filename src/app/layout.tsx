import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "QuietDesk — The Ultimate YouTube Learning Companion",
  description:
    "A focused study space where you can watch curated YouTube lessons, ask a context-aware AI, snap timestamped screenshots, and revise — all in one place.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-[#FAF8F4] text-[#141517] selection:bg-[#FDE6B8] selection:text-[#141517]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
