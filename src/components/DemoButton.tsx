"use client";

import { useState, type ReactNode } from "react";
import { completeClientAuth } from "@/components/SessionBridge";

export function DemoButton({
  next = "/play",
  className = "btn btn-primary text-base",
  children,
}: {
  next?: string;
  className?: string;
  children: ReactNode;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function launch() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/auth/demo", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ next }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        token?: string;
        next?: string;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "Could not start the demo.");
      }
      await completeClientAuth(data.next ?? next, data.token);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not open demo. Please try again.");
      setLoading(false);
    }
  }

  return (
    <span className="inline-flex flex-col items-start">
      <button type="button" onClick={launch} disabled={loading} className={className}>
        {loading ? "⏳ Opening demo…" : children}
      </button>
      {error && <span className="mt-1.5 rounded-lg bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">{error}</span>}
    </span>
  );
}
