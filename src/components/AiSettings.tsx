"use client";

import { useEffect, useState } from "react";
import type { ProviderStatus } from "@/lib/ai-providers";

type ModelsResponse = {
  models?: string[];
  source?: "live" | "default";
  error?: string;
  providers?: ProviderStatus[];
};

export function AiSettings({ initialProviders }: { initialProviders: ProviderStatus[] }) {
  const [providers, setProviders] = useState<ProviderStatus[]>(initialProviders);
  const [selectedId, setSelectedId] = useState<string>(
    initialProviders.find((p) => p.configured)?.id ?? "mistral",
  );
  const [apiKey, setApiKey] = useState("");
  const [models, setModels] = useState<string[]>([]);
  const [modelSource, setModelSource] = useState<"live" | "default" | null>(null);
  const [selectedModel, setSelectedModel] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const selected = providers.find((p) => p.id === selectedId) ?? providers[0];

  async function loadModels(providerId: string, keyOverride?: string) {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ provider: providerId });
      if (keyOverride) qs.set("key", keyOverride);
      const res = await fetch(`/api/ai/models?${qs.toString()}`, { cache: "no-store" });
      const data = (await res.json()) as ModelsResponse;
      if (!res.ok) {
        setError(data.error ?? "Could not load models for that provider.");
        setModels([]);
        setModelSource(null);
        return;
      }
      const list = data.models ?? [];
      setModels(list);
      setModelSource(data.source ?? "default");
      setSelectedModel((prev) => (prev && list.includes(prev) ? prev : list[0] ?? ""));
      if (data.source === "live") {
        setNotice(`Live model list loaded (${list.length} models).`);
      } else if (data.error) {
        setError(data.error);
      }
    } catch {
      setError("Could not reach the model list service. Showing built-in defaults.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadModels(selectedId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  async function refreshProviders() {
    try {
      const res = await fetch("/api/ai/models", { cache: "no-store" });
      const data = (await res.json()) as ModelsResponse;
      if (data.providers) setProviders(data.providers);
    } catch {
      // Keep the server-rendered list.
    }
  }

  async function handleKeyBlur() {
    if (!apiKey.trim()) return;
    await loadModels(selectedId, apiKey.trim());
  }

  async function handleTest() {
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const qs = new URLSearchParams({ provider: selectedId });
      if (apiKey.trim()) qs.set("key", apiKey.trim());
      const res = await fetch(`/api/ai/models?${qs.toString()}`, { cache: "no-store" });
      const data = (await res.json()) as ModelsResponse;
      if (!res.ok) {
        setError(data.error ?? "That key did not work for this provider.");
        return;
      }
      setModels(data.models ?? []);
      setModelSource(data.source ?? "default");
      setSelectedModel((prev) => (prev && (data.models ?? []).includes(prev) ? prev : (data.models ?? [])[0] ?? ""));
      setNotice(
        data.source === "live"
          ? `✅ Key works! ${data.models?.length ?? 0} live models available from ${selected?.label}.`
          : `Key accepted, but the live list was unavailable — showing built-in models.`,
      );
      await refreshProviders();
    } catch {
      setError("Could not test that key. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (!selected) return null;

  return (
    <section className="glass-card p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">🤖 AI provider &amp; models</h2>
          <p className="mt-1 text-sm muted">
            Choose a provider, paste its API key, and pick a model from the live dropdown. Keys are read from server
            environment variables — the field below is only used to fetch the model list and test the key.
          </p>
        </div>
        <span className={`chip ${providers.some((p) => p.configured) ? "bg-emerald-100 text-emerald-700" : ""}`}>
          {providers.some((p) => p.configured) ? "✅ A provider key is configured" : "ℹ️ Offline tutor active"}
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {providers.map((p) => {
          const active = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedId(p.id);
                setApiKey("");
                setNotice("");
              }}
              className={`rounded-2xl border-2 p-4 text-left transition ${
                active ? "border-purple-400 bg-purple-50 shadow-md" : "border-slate-200 bg-white hover:border-purple-200"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-lg">
                  {p.emoji} {p.label}
                </span>
                <span className={`chip ${p.configured ? "bg-emerald-100 text-emerald-700" : "bg-slate-100"}`}>
                  {p.configured ? "Key set" : "No key"}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed muted">{p.blurb}</p>
              <p className="mt-2 text-[11px] font-bold text-slate-500">
                Env: <code className="rounded bg-slate-100 px-1">{p.keyEnv}</code>
              </p>
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_auto]">
        <div>
          <label className="label" htmlFor="ai-key">
            {selected.label} API key
          </label>
          <input
            id="ai-key"
            type="password"
            className="input font-mono text-sm"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            onBlur={handleKeyBlur}
            placeholder={selected.configured ? `Already configured via ${selected.keyEnv} — paste to test a different key` : "Paste your key here…"}
            autoComplete="off"
          />
          <p className="mt-1.5 text-xs muted">
            Get a key:{" "}
            <a href={selected.keyUrl} target="_blank" rel="noreferrer" className="font-bold text-purple-600 underline">
              {selected.keyUrl.replace("https://", "")}
            </a>
          </p>
        </div>
        <div className="flex items-end">
          <button type="button" onClick={handleTest} disabled={loading} className="btn btn-primary">
            {loading ? "⏳ Checking…" : "🔌 Test key & load models"}
          </button>
        </div>
      </div>

      <div className="mt-4">
        <label className="label" htmlFor="ai-model">
          Model {modelSource === "live" ? <span className="text-emerald-600">(live list)</span> : modelSource === "default" ? <span className="text-amber-600">(built-in list)</span> : null}
        </label>
        {loading ? (
          <p className="rounded-xl bg-purple-50 px-4 py-3 text-sm font-bold text-purple-700">⏳ Fetching available models from {selected.label}…</p>
        ) : models.length > 0 ? (
          <select
            id="ai-model"
            className="select font-mono text-sm"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
          >
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        ) : (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-500">
            No models loaded yet — paste a key above and click “Test key &amp; load models”.
          </p>
        )}
        <p className="mt-1.5 text-xs muted">
          Default for {selected.label}: <code className="rounded bg-slate-100 px-1">{selected.defaultModel}</code>
          {selectedModel && selectedModel !== selected.activeModel ? (
            <>
              {" "}· Selected: <code className="rounded bg-purple-100 px-1 text-purple-700">{selectedModel}</code>
            </>
          ) : null}
        </p>
      </div>

      {notice && <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">{notice}</p>}
      {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600">{error}</p>}

      <div className="mt-4 rounded-2xl bg-violet-50 p-4 text-xs leading-relaxed text-slate-700">
        <p className="font-extrabold text-purple-700">How to activate the selected model</p>
        <p className="mt-1">
          Add these to your <code className="rounded bg-white px-1">.env</code> (or Vercel → Settings → Environment Variables) and redeploy:
        </p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-white p-3 font-mono text-[11px] leading-relaxed">
{`${selected.keyEnv}=your_key_here
${selected.id === "mistral" ? "MISTRAL_MODEL" : selected.id === "nvidia" ? "NVIDIA_MODEL" : selected.id === "groq" ? "GROQ_MODEL" : selected.id === "gemini" ? "GEMINI_MODEL" : "OPENAI_MODEL"}=${selectedModel || selected.defaultModel}`}
        </pre>
        <p className="mt-1.5">
          The first provider with a key (in the order OpenAI → Mistral → NVIDIA → Groq → Gemini) powers the tutor. Without any key, the built-in offline tutor answers everything.
        </p>
      </div>
    </section>
  );
}
