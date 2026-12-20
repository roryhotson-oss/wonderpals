/**
 * Multi-provider AI registry for WonderPals.
 *
 * Mistral, NVIDIA (NIM), Groq and OpenAI all expose an OpenAI-compatible
 * `/chat/completions` endpoint, so one generic caller handles them all.
 * Gemini uses its native `generateContent` endpoint and is handled separately.
 *
 * Keys are read from server environment variables only:
 *   OPENAI_API_KEY, MISTRAL_API_KEY, NVIDIA_API_KEY, GROQ_API_KEY, GEMINI_API_KEY
 *
 * Model lists are fetched live from each provider's `/models` endpoint when a
 * key is present, and fall back to curated defaults otherwise.
 */

export type ProviderId = "openai" | "mistral" | "nvidia" | "groq" | "gemini";

export type ProviderDef = {
  id: ProviderId;
  label: string;
  emoji: string;
  envKey: string;
  baseUrl: string;
  defaultModel: string;
  defaultModels: string[];
  keyUrl: string;
  blurb: string;
};

export const PROVIDERS: ProviderDef[] = [
  {
    id: "openai",
    label: "OpenAI",
    emoji: "🤖",
    envKey: "OPENAI_API_KEY",
    baseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    defaultModels: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4.1"],
    keyUrl: "https://platform.openai.com/api-keys",
    blurb: "GPT-4o family — strong reasoning and kid-friendly explanations.",
  },
  {
    id: "mistral",
    label: "Mistral AI",
    emoji: "🇫🇷",
    envKey: "MISTRAL_API_KEY",
    baseUrl: "https://api.mistral.ai/v1",
    defaultModel: "mistral-small-latest",
    defaultModels: [
      "mistral-small-latest",
      "mistral-medium-latest",
      "mistral-large-latest",
      "ministral-8b-latest",
      "mistral-small-2603",
      "mistral-medium-3-5",
      "mistral-large-2512",
      "ministral-3b-2512",
      "ministral-8b-2512",
      "ministral-14b-2512",
      "codestral-latest",
    ],
    keyUrl: "https://console.mistral.ai/api-keys",
    blurb: "Fast, European-hosted models — great value for classroom-style tutoring.",
  },
  {
    id: "nvidia",
    label: "NVIDIA NIM",
    emoji: "💚",
    envKey: "NVIDIA_API_KEY",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    defaultModel: "meta/llama-3.1-8b-instruct",
    defaultModels: [
      "meta/llama-3.1-8b-instruct",
      "meta/llama-3.1-70b-instruct",
      "meta/llama-3.3-70b-instruct",
      "nvidia/nemotron-3-nano-30b-a3b",
      "nvidia/nemotron-3-super-120b-a12b",
      "nvidia/nemotron-3-ultra-550b-a55b",
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
      "mistralai/mistral-large-4-1t-a52b",
      "qwen/qwen3-next-80b-a3b-instruct",
      "deepseek-ai/deepseek-v4-flash",
      "z-ai/glm-5.3-flash",
    ],
    keyUrl: "https://build.nvidia.com/settings",
    blurb: "NVIDIA's hosted catalog — Llama, Nemotron, Qwen, DeepSeek and more on one key.",
  },
  {
    id: "groq",
    label: "Groq",
    emoji: "⚡",
    envKey: "GROQ_API_KEY",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "openai/gpt-oss-20b",
    defaultModels: [
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
      "qwen/qwen3.8-27b",
      "openai/gpt-oss-safeguard-20b",
    ],
    keyUrl: "https://console.groq.com/keys",
    blurb: "Blazing-fast inference (hundreds of tokens/sec) — brilliant for live kid chat.",
  },
  {
    id: "gemini",
    label: "Google Gemini",
    emoji: "✨",
    envKey: "GEMINI_API_KEY",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-2.0-flash",
    defaultModels: ["gemini-2.0-flash", "gemini-2.5-flash", "gemini-2.5-pro", "gemini-1.5-flash"],
    keyUrl: "https://aistudio.google.com/app/apikey",
    blurb: "Google's multimodal family with a generous free tier.",
  },
];

export function providerById(id: string): ProviderDef | null {
  return PROVIDERS.find((p) => p.id === id) ?? null;
}

export function getApiKey(provider: ProviderDef): string {
  const direct = process.env[provider.envKey];
  if (direct) return direct;
  if (provider.id === "gemini") {
    return process.env.GEMINI_API_KEY ?? process.env.GOOGLE_API_KEY ?? "";
  }
  if (provider.id === "openai") {
    return process.env.OPENAI_API_KEY ?? "";
  }
  if (provider.id === "nvidia") {
    return process.env.NVIDIA_API_KEY ?? process.env.NVIDIA_NIM_API_KEY ?? "";
  }
  return "";
}

export function getModelOverride(provider: ProviderDef): string {
  const map: Record<ProviderId, string | undefined> = {
    openai: process.env.OPENAI_MODEL,
    mistral: process.env.MISTRAL_MODEL,
    nvidia: process.env.NVIDIA_MODEL,
    groq: process.env.GROQ_MODEL,
    gemini: process.env.GEMINI_MODEL,
  };
  return map[provider.id] ?? "";
}

export function getBaseUrl(provider: ProviderDef): string {
  const map: Record<ProviderId, string | undefined> = {
    openai: process.env.OPENAI_BASE_URL,
    mistral: process.env.MISTRAL_BASE_URL,
    nvidia: process.env.NVIDIA_BASE_URL,
    groq: process.env.GROQ_BASE_URL,
    gemini: undefined,
  };
  const custom = map[provider.id];
  return (custom ?? provider.baseUrl).replace(/\/$/, "");
}

export type ProviderStatus = {
  id: ProviderId;
  label: string;
  emoji: string;
  configured: boolean;
  keyEnv: string;
  keyUrl: string;
  defaultModel: string;
  defaultModels: string[];
  activeModel: string;
  blurb: string;
};

export function providerStatuses(): ProviderStatus[] {
  return PROVIDERS.map((p) => {
    const key = getApiKey(p);
    return {
      id: p.id,
      label: p.label,
      emoji: p.emoji,
      configured: Boolean(key),
      keyEnv: p.envKey,
      keyUrl: p.keyUrl,
      defaultModel: p.defaultModel,
      defaultModels: p.defaultModels,
      activeModel: getModelOverride(p) || p.defaultModel,
      blurb: p.blurb,
    };
  });
}

export function activeProvider(): ProviderDef | null {
  for (const p of PROVIDERS) {
    if (getApiKey(p)) return p;
  }
  return null;
}

/**
 * Fetch the live list of models available to a key from the provider's
 * `/models` endpoint. Returns null when no key is configured or the call fails.
 */
export async function fetchProviderModels(
  providerId: string,
  apiKeyOverride?: string,
): Promise<{ models: string[]; source: "live" | "default"; error?: string } | null> {
  const provider = providerById(providerId);
  if (!provider) return null;
  const apiKey = (apiKeyOverride ?? "").trim() || getApiKey(provider);
  if (!apiKey) return null;

  const base = getBaseUrl(provider);
  try {
    if (provider.id === "gemini") {
      const res = await fetch(`${base}/models?key=${encodeURIComponent(apiKey)}`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return { models: provider.defaultModels, source: "default", error: `Gemini returned HTTP ${res.status}` };
      const data = (await res.json()) as { models?: { name?: string }[] };
      const ids = (data.models ?? [])
        .map((m) => (m.name ?? "").replace(/^models\//, ""))
        .filter(Boolean)
        .sort();
      return { models: ids.length ? ids : provider.defaultModels, source: ids.length ? "live" : "default" };
    }

    const res = await fetch(`${base}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      return {
        models: provider.defaultModels,
        source: "default",
        error: `${provider.label} returned HTTP ${res.status} — check the key.`,
      };
    }
    const data = (await res.json()) as { data?: { id?: string }[] };
    const ids = (data.data ?? []).map((m) => m.id ?? "").filter(Boolean).sort();
    return { models: ids.length ? ids : provider.defaultModels, source: ids.length ? "live" : "default" };
  } catch {
    return { models: provider.defaultModels, source: "default", error: `${provider.label} could not be reached.` };
  }
}
