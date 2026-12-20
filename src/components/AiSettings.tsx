"use client";

import { useEffect, useRef, useState } from "react";
import type { ProviderStatus } from "@/lib/ai-providers";

type ModelsResponse = {
  models?: string[];
  source?: "live" | "default";
  error?: string;
  providers?: ProviderStatus[];
};

export function AiSettings({
  initialProviders,
  savedProvider,
  savedModel,
}: {
  initialProviders: ProviderStatus[];
  savedProvider?: string | null;
  savedModel?: string | null;
}) {
  const initialId =
    (savedProvider && initialProviders.some((p) => p.id === savedProvider) ? savedProvider : null) ??
    initialProviders.find((p) => p.configured)?.id ??
    "mistral";
  const initialProvider = initialProviders.find((p) => p.id === initialId) ?? initialProviders[0];

  const [providers, setProviders] = useState<ProviderStatus[]>(initialProviders);
  const [selectedId, setSelectedId] = useState<string>(initialId);
  const [apiKey, setApiKey] = useState("");
  const [models, setModels] = useState<string[]>(() => initialProvider?.defaultModels ?? []);
  const [modelSource, setModelSource] = useState<"live" | "default">("default");
  const [selectedModel, setSelectedModel] = useState<string>(
    () =>
      (savedProvider === initialId && savedModel ? savedModel : null) ??
      initialProvider?.activeModel ??
      initialProvider?.defaultModel ??
      "",
  );
  const [activeSaved, setActiveSaved] = useState<{ provider: string | null; model: string | null }>({
    provider: savedProvider ?? null,
    model: savedModel ?? null,
  });
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const selected = providers.find((p) => p.id === selectedId) ?? providers[0];

  async function fetchModelsFor(providerId: string, keyOverride?: string, showNote = true) {
    setLoading(true);
    setError("");
    try {
      const qs = new URLSearchParams({ provider: providerId });
      if (keyOverride) qs.set("key", keyOverride);
      const res = await fetch(`/api/ai/models?${qs.toString()}`, { cache: "no-store" });
      const data = (await res.json()) as ModelsResponse;
      if (!res.ok) {
        setError(data.error ?? "Could not load models for that provider.");
        return;
      }
      const list = data.models ?? [];
      if (list.length > 0) {
        setModels(list);
        setSelectedModel((prev) => (prev && list.includes(prev) ? prev : list[0] ?? ""));
      }
      setModelSource(data.source ?? "default");
      if (data.source === "live" && showNote) {
        setNotice(`✅ Live model list loaded (${list.length} models from ${providers.find((p) => p.id === providerId)?.label ?? providerId}).`);
      } else if (data.error && keyOverride) {
        setError(data.error);
      }
    } catch {
      setError("Could not reach the model list service. Showing built-in defaults.");
    } finally {
      setLoading(false);
    }
  }

  // Only refresh live models asynchronously in the background if the provider already has a server key set.
  useEffect(() => {
    const p = providers.find((item) => item.id === selectedId);
    if (!p?.configured) return;
    let cancelled = false;
    fetch(`/api/ai/models?provider=${encodeURIComponent(selectedId)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ModelsResponse | null) => {
        if (cancelled || !data?.models?.length) return;
        setModels(data.models);
        setModelSource(data.source ?? "default");
        setSelectedModel((prev) => (prev && data.models!.includes(prev) ? prev : data.models![0] ?? ""));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [selectedId, providers]);

  function selectProvider(p: ProviderStatus) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSelectedId(p.id);
    setApiKey("");
    setError("");
    setNotice("");
    setModels(p.defaultModels);
    setModelSource("default");
    setSelectedModel(
      activeSaved.provider === p.id && activeSaved.model
        ? activeSaved.model
        : p.activeModel || p.defaultModel || p.defaultModels[0] || "",
    );
  }

  function handleKeyChange(nextKey: string) {
    setApiKey(nextKey);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const trimmed = nextKey.trim();
    if (trimmed.length >= 10) {
      debounceRef.current = setTimeout(() => {
        void fetchModelsFor(selectedId, trimmed, true);
      }, 450);
    }
  }

  async function handleSaveChoice() {
    if (!selected) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const res = await fetch("/api/ai/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: selected.id, model: selectedModel }),
      });
      const data = (await res.json()) as { ok?: boolean; provider?: string; model?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not save model preference.");
        return;
      }
      setActiveSaved({ provider: data.provider ?? selected.id, model: data.model ?? selectedModel });
      setNotice(`✅ Saved ${selected.label} · ${data.model ?? selectedModel} for your family.`);
    } catch {
      setError("Could not save preference. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function refreshProviders() {
    try {
      const res = await fetch("/api/ai/models", { cache: "no-store" });
      const data = (await res.json()) as ModelsResponse;
      if (data.providers) setProviders(data.providers);
    } catch {
      // Keep existing list
    }
  }

  if (!selected) return null;

  const envModelName =
    selected.id === "mistral"
      ? "MISTRAL_MODEL"
      : selected.id === "nvidia"
        ? "NVIDIA_MODEL"
        : selected.id === "groq"
          ? "GROQ_MODEL"
          : selected.id === "gemini"
            ? "GEMINI_MODEL"
            : "OPENAI_MODEL";

  return (
    <section id="ai-models" className="glass-card p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">🤖 AI provider &amp; models</h2>
          <p className="mt-1 text-sm muted">
            Choose a provider (Mistral AI, NVIDIA NIM, Groq, OpenAI or Gemini). Paste its API key below and the dropdown automatically loads the available models.
          </p>
        </div>
        <span className={`chip ${providers.some((p) => p.configured) ? "bg-emerald-100 text-emerald-700" : ""}`}>
          {providers.some((p) => p.configured)
            ? `✅ ${activeSaved.model ? `${activeSaved.provider}: ${activeSaved.model}` : "Cloud AI key ready"}`
            : "ℹ️ Offline tutor active"}
        </span>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {providers.map((p) => {
          const active = p.id === selectedId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => selectProvider(p)}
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
            onChange={(e) => handleKeyChange(e.target.value)}
            placeholder={
              selected.configured
                ? `Configured via ${selected.keyEnv} — paste a key to test & refresh models`
                : "Paste your API key here — available models will load automatically…"
            }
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
          <button
            type="button"
            onClick={() => {
              void fetchModelsFor(selectedId, apiKey.trim() || undefined, true).then(refreshProviders);
            }}
            disabled={loading}
            className="btn btn-primary"
          >
            {loading ? "⏳ Checking…" : "🔌 Test key & load models"}
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="ai-model">
            Available models{" "}
            {modelSource === "live" ? (
              <span className="text-emerald-600">(live from {selected.label} · {models.length})</span>
            ) : (
              <span className="text-amber-600">(built-in list · paste key for live list)</span>
            )}
          </label>
          <select
            id="ai-model"
            className="select font-mono text-sm"
            value={selectedModel}
            onChange={(e) => setSelectedModel(e.target.value)}
            disabled={loading || models.length === 0}
          >
            {models.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
        <button type="button" onClick={handleSaveChoice} disabled={saving || !selectedModel} className="btn btn-soft">
          {saving ? "Saving…" : "💾 Use this model"}
        </button>
      </div>

      <p className="mt-1.5 text-xs muted">
        Default for {selected.label}: <code className="rounded bg-slate-100 px-1">{selected.defaultModel}</code>
        {selectedModel ? (
          <>
            {" "}· Selected: <code className="rounded bg-purple-100 px-1 text-purple-700">{selectedModel}</code>
          </>
        ) : null}
      </p>

      {notice && <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-700">{notice}</p>}
      {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-bold text-red-600">{error}</p>}

      <div className="mt-4 rounded-2xl bg-violet-50 p-4 text-xs leading-relaxed text-slate-700">
        <p className="font-extrabold text-purple-700">Server environment variables (for live tutoring)</p>
        <p className="mt-1">
          Keys stay securely on the server. Add these to <code className="rounded bg-white px-1">.env</code> (or Vercel → Settings → Environment Variables) and redeploy:
        </p>
        <pre className="mt-2 overflow-x-auto rounded-xl bg-white p-3 font-mono text-[11px] leading-relaxed">
{`${selected.keyEnv}=your_key_here
${envModelName}=${selectedModel || selected.defaultModel}`}
        </pre>
      </div>
    </section>
  );
}
