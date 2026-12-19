"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

export function AuthForm({ next }: { next: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, name, email, password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Could not sign in");
        return;
      }
      router.push(next || "/dashboard");
      router.refresh();
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function useDemo() {
    setMode("login");
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError("");
  }

  async function openDemo() {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "login", email: DEMO_EMAIL, password: DEMO_PASSWORD }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Demo could not open. Please try again.");
        return;
      }
      router.push(next || "/play");
      router.refresh();
    } catch {
      setError("Demo could not open. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass-card w-full max-w-lg p-7 sm:p-9">
      <div className="mb-6 flex rounded-full bg-[#f1ecff] p-1">
        {(["login", "signup"] as const).map((option) => (
          <button key={option} className={`tab-btn flex-1 ${mode === option ? "active" : ""}`} onClick={() => { setMode(option); setError(""); }}>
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
        <button className="btn btn-primary w-full text-base" disabled={loading}>{loading ? "Opening your family space…" : mode === "login" ? "🔑 Sign in" : "✨ Create account"}</button>
      </form>
      <div className="divider my-6" />
      <button className="btn btn-sunny w-full text-base" onClick={openDemo} disabled={loading}>
        {loading ? "Opening demo…" : "🚀 Open demo instantly"}
      </button>
      <button className="btn btn-soft mt-2 w-full" onClick={useDemo}>🎁 Fill demo credentials instead</button>
      <p className="mt-3 text-center text-xs muted">Demo: {DEMO_EMAIL} / {DEMO_PASSWORD}</p>
    </div>
  );
}
