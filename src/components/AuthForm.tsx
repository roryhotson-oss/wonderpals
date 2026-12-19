"use client";

import { useState, type FormEvent } from "react";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";
import { completeClientAuth } from "@/components/SessionBridge";

export function AuthForm({ next, demoError }: { next: string; demoError?: boolean }) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(demoError ? "The demo took a moment to wake up — tap Open demo instantly below." : "");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, name, email, password }),
      });
      const data = (await response.json()) as { error?: string; token?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not sign in");
        setLoading(false);
        return;
      }
      await completeClientAuth(next || "/dashboard", data.token);
    } catch {
      setError("Could not connect. Please try again.");
      setLoading(false);
    }
  }

  function useDemo() {
    setMode("login");
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError("");
  }

  async function openDemo(target: string) {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth/demo", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ next: target }),
      });
      const data = (await response.json()) as { ok?: boolean; token?: string; next?: string; error?: string };
      if (!response.ok || !data.ok) {
        setError(data.error ?? "Demo could not open. Please try again.");
        setLoading(false);
        return;
      }
      await completeClientAuth(data.next ?? target, data.token);
    } catch {
      setError("Demo could not open. Check your connection and try again.");
      setLoading(false);
    }
  }

  return (
    <div className="glass-card w-full max-w-lg p-7 sm:p-9">
      <div className="mb-6 flex rounded-full bg-[#f1ecff] p-1">
        {(["login", "signup"] as const).map((option) => (
          <button
            type="button"
            key={option}
            className={`tab-btn flex-1 ${mode === option ? "active" : ""}`}
            onClick={() => { setMode(option); setError(""); }}
          >
            {option === "login" ? "Sign in" : "Create account"}
          </button>
        ))}
      </div>
      <h1 className="font-display text-3xl">{mode === "login" ? "Welcome back, grown-up" : "Create a family account"}</h1>
      <p className="mt-2 text-sm muted">Your parent area holds the controls, child profiles and full conversation history.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        {mode === "signup" && (
          <div>
            <label className="label" htmlFor="name">Your name</label>
            <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Morgan" autoComplete="name" />
          </div>
        )}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="parent@example.com" autoComplete="email" />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" className="input" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 6 characters" autoComplete={mode === "login" ? "current-password" : "new-password"} />
        </div>
        {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p>}
        <button type="submit" className="btn btn-primary w-full text-base" disabled={loading}>
          {loading ? "Opening your family space…" : mode === "login" ? "🔑 Sign in" : "✨ Create account"}
        </button>
      </form>
      <div className="divider my-6" />
      <div className="grid gap-2 sm:grid-cols-2">
        <button type="button" className="btn btn-sunny w-full text-sm" onClick={() => openDemo("/play")} disabled={loading}>
          {loading ? "Opening…" : "🚀 Open Kid Demo"}
        </button>
        <button type="button" className="btn btn-soft w-full text-sm" onClick={() => openDemo("/dashboard")} disabled={loading}>
          {loading ? "Opening…" : "🛡️ Parent Demo"}
        </button>
      </div>
      <button type="button" className="btn btn-outline mt-2 w-full btn-sm" onClick={useDemo}>🎁 Fill demo credentials instead</button>
      <p className="mt-3 text-center text-xs muted">Demo: {DEMO_EMAIL} / {DEMO_PASSWORD}</p>
    </div>
  );
}
