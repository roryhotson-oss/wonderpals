import { getSessionAdult } from "@/lib/auth";
import { fetchProviderModels, providerStatuses } from "@/lib/ai-providers";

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

  const result = await fetchProviderModels(provider, key);
  if (!result) {
    return Response.json({ error: "Unknown provider or no API key configured for it." }, { status: 400 });
  }
  return Response.json({ provider, ...result });
}
