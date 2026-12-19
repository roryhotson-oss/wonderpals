import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SessionBridge } from "@/components/SessionBridge";
import "./globals.css";

export const metadata: Metadata = {
  title: "WonderPals — Safe AI Learning Pals for Kids",
  description: "Voice-first AI learning companion with characters, maths and English puzzles, parent controls and age 5–15 learning stages.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#7c5ce0",
};

export const dynamic = "force-dynamic";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <SessionBridge />
        <SiteHeader />
        {children}
        <footer className="mt-16 border-t border-white/70 bg-white/50 px-6 py-8 text-center text-sm text-slate-500">
          <p className="font-bold text-slate-600">WonderPals ✨ Made for curious kids, guided by grown-ups.</p>
          <p className="mt-1">No ads · Parent-controlled · Conversations stored in your family account</p>
        </footer>
      </body>
    </html>
  );
}
