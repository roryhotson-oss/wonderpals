import { getSessionAdult } from "@/lib/auth";
import { fetchProviderModels, providerById, providerStatuses } from "@/lib/ai-providers";

export const dynamic = "force-dynamic";

/**
 * GET /api/ai/models?provider=mistral&key=... (key optional)
 * Returns the live model list for the chosen provider (or curated defaults).
 */
export async function GET(request: Request) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });

  const url = new URL(request.url);
  const provider = url.searchParams.get("provider") ?? "";
  const key = url.searchParams.get("key") ?? "";

  if (!provider) {
    return Response.json({ providers: providerStatuses() });
  }

  const def = providerById(provider);
  if (!def) {
    return Response.json({ error: "Unknown provider." }, { status: 400 });
  }

  const result = await fetchProviderModels(provider, key);
  if (!result) {
    // No key configured yet — still return the built-in model list so the
    // dropdown is populated and the parent can see available models.
    return Response.json({
      provider,
      models: def.defaultModels,
      source: "default",
      error: `No ${def.envKey} configured yet. Showing built-in models — paste a key to load the live list.`,
    });
  }
  return Response.json({ provider, ...result });
}
