"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type PushResult = {
  ok?: boolean;
  createdRepo?: boolean;
  authenticatedAs?: string;
  owner?: string;
  repo?: string;
  branch?: string;
  repoUrl?: string;
  vercelDeployUrl?: string;
  error?: string;
};

export function DeployClient({ envTokenConfigured }: { envTokenConfigured: boolean }) {
  const [owner, setOwner] = useState("roryhotson-oss");
  const [repo, setRepo] = useState("wonderpals");
  const [token, setToken] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PushResult | null>(null);
  const [error, setError] = useState("");

  async function handlePush(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const response = await fetch("/api/github/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ owner, repo, token, isPrivate }),
      });
      const data = (await response.json().catch(() => ({}))) as PushResult;
      if (!response.ok || !data.ok) {
        setError(data.error ?? "Push failed. Check your GitHub token and try again.");
      } else {
        setResult(data);
        setToken("");
      }
    } catch {
      setError("Network error while pushing to GitHub. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip">📦 GitHub · Vercel · Android APK</span>
          <h1 className="font-display mt-3 text-4xl">Push to GitHub &amp; Deploy</h1>
          <p className="mt-2 muted">
            Pre-configured for{" "}
            <a
              href="https://github.com/roryhotson-oss?tab=repositories"
              target="_blank"
              rel="noreferrer"
              className="font-bold text-purple-700 underline"
            >
              github.com/roryhotson-oss
            </a>{" "}
            / <strong className="text-slate-700">{repo || "wonderpals"}</strong> on branch{" "}
            <code className="rounded bg-purple-50 px-1.5 py-0.5 text-purple-700">main</code>.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/export" download="wonderpals.zip" className="btn btn-soft btn-sm">
            ⬇️ Download wonderpals.zip
          </a>
          <Link href="/" className="btn btn-outline btn-sm">← Home</Link>
        </div>
      </div>

      <div className="mt-7 grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <section className="glass-card p-6 sm:p-8">
          <h2 className="font-display text-2xl">1. One-click push to GitHub</h2>
          <p className="mt-1 text-sm muted">
            Creates the repository if it doesn&apos;t exist yet and pushes all committed code (excluding <code className="text-xs">.env</code> secrets). Your token is used once in memory and never saved.
          </p>

          <form onSubmit={handlePush} className="mt-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="gh-owner">GitHub username / org</label>
                <input
                  id="gh-owner"
                  className="input"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="roryhotson-oss"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="gh-repo">Repository name</label>
                <input
                  id="gh-repo"
                  className="input"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  placeholder="wonderpals"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="gh-token">
                GitHub Personal Access Token {envTokenConfigured ? "(optional — GITHUB_TOKEN detected)" : "(required)"}
              </label>
              <input
                id="gh-token"
                type="password"
                className="input font-mono text-sm"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                required={!envTokenConfigured}
                autoComplete="off"
              />
              <p className="mt-1.5 text-xs muted">
                Need a token? Open{" "}
                <a
                  href="https://github.com/settings/tokens/new?description=WonderPals+Deploy&scopes=repo"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-purple-600 underline"
                >
                  github.com/settings/tokens/new
                </a>
                , tick <strong>repo</strong>, click <strong>Generate token</strong>, and paste it above.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsPrivate(!isPrivate)}
              className="flex w-full items-center gap-3 rounded-2xl bg-violet-50 p-3 text-left"
            >
              <span className="flex-1 text-sm font-extrabold">
                {isPrivate ? "🔒 Create as Private repository" : "🌐 Create as Public repository"}
              </span>
              <span className={`toggle-track ${isPrivate ? "on" : ""}`}>
                <span className="toggle-knob block" />
              </span>
            </button>

            {error && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                {error}
              </div>
            )}

            {result?.ok && result.repoUrl && (
              <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900">
                <p className="font-display text-lg text-emerald-800">
                  ✅ Pushed to {result.owner}/{result.repo} ({result.branch})!
                </p>
                <p className="mt-1 text-xs">
                  {result.createdRepo ? "Created new GitHub repository and pushed code." : "Updated existing GitHub repository."}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a
                    href={result.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-primary btn-sm"
                  >
                    🐙 Open on GitHub
                  </a>
                  {result.vercelDeployUrl && (
                    <a
                      href={result.vercelDeployUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-sunny btn-sm"
                    >
                      ▲ Deploy on Vercel
                    </a>
                  )}
                </div>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary w-full text-base">
              {loading ? "⏳ Pushing to GitHub…" : `🚀 Push to GitHub (${owner || "roryhotson-oss"}/${repo || "wonderpals"})`}
            </button>
          </form>
        </section>

        <div className="space-y-5">
          <section className="soft-card p-6">
            <h2 className="font-display text-xl">2. Download source ZIP</h2>
            <p className="mt-2 text-xs leading-relaxed muted">
              Prefer pushing from GitHub Desktop or your own computer? Download the complete clean project ZIP (no <code className="text-[11px]">node_modules</code> or <code className="text-[11px]">.env</code>).
            </p>
            <a href="/api/export" download="wonderpals.zip" className="btn btn-soft mt-4 w-full text-sm">
              ⬇️ Download wonderpals.zip
            </a>
          </section>

          <section className="soft-card p-6">
            <h2 className="font-display text-xl">3. Deploy &amp; make an APK</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-slate-700">
              <li>
                <strong>Push to GitHub</strong> using the form on the left.
              </li>
              <li>
                <strong>Deploy to Vercel</strong> (free) and add a free <strong>Neon</strong> or <strong>Supabase</strong> PostgreSQL <code className="text-[11px]">DATABASE_URL</code>, then run <code className="text-[11px]">npx drizzle-kit push</code> once against that URL.
              </li>
              <li>
                <strong>Turn into an Android APK:</strong> paste your live <code className="text-[11px]">https://...vercel.app</code> URL into{" "}
                <a href="https://www.pwabuilder.com" target="_blank" rel="noreferrer" className="font-bold text-purple-600 underline">
                  PWABuilder.com
                </a>{" "}
                → <strong>Package for stores → Android → Download APK</strong> (the PWA manifest is already built in!), or use the included <code className="text-[11px]">capacitor.config.ts</code>.
              </li>
            </ol>
          </section>
        </div>
      </div>
    </main>
  );
}
