"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { SessionAdult } from "@/lib/auth";
import { AppLink } from "@/components/AppLink";
import { DemoButton } from "@/components/DemoButton";
import { SignOutButton } from "@/components/SignOutButton";
import { getFallbackToken } from "@/components/SessionBridge";

export function SiteHeaderNav({ initialAdult }: { initialAdult: SessionAdult | null }) {
  const [clientAdult, setClientAdult] = useState<SessionAdult | null>(null);
  const adult = initialAdult ?? clientAdult;

  useEffect(() => {
    if (initialAdult) return;
    const token = getFallbackToken();
    if (!token) return;
    let cancelled = false;
    fetch("/api/auth", {
      credentials: "include",
      headers: { "x-wonderpals-session": token },
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((data: { adult?: SessionAdult | null }) => {
        if (!cancelled && data.adult) setClientAdult(data.adult);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [initialAdult]);

  if (adult) {
    return (
      <nav className="ml-auto flex items-center gap-1.5 text-sm font-bold sm:gap-2">
        <AppLink className="btn btn-soft btn-sm hidden sm:inline-flex" href="/play">🎮 Kid zone</AppLink>
        <AppLink className="btn btn-outline btn-sm" href="/dashboard">🛡️ Parent</AppLink>
        <AppLink className="btn btn-outline btn-sm hidden md:inline-flex" href="/manage/kids">⚙️ Manage</AppLink>
        <Link className="btn btn-outline btn-sm hidden sm:inline-flex" href="/deploy">📦 GitHub</Link>
        <span className="hidden text-xs font-semibold text-slate-500 lg:inline">{adult.name}</span>
        <SignOutButton />
      </nav>
    );
  }

  return (
    <nav className="ml-auto flex items-center gap-1.5 text-sm font-bold sm:gap-2">
      <Link className="btn btn-outline btn-sm hidden sm:inline-flex" href="/deploy">📦 GitHub</Link>
      <DemoButton next="/play" className="btn btn-sunny btn-sm">🚀 Try demo</DemoButton>
      <Link className="btn btn-primary btn-sm" href="/signin">Parent sign in</Link>
    </nav>
  );
}
