import { eq } from "drizzle-orm";
import { db } from "@/db";
import { adultUsers } from "@/db/schema";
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
    return Response.json({
      providers: providerStatuses(),
      savedProvider: adult.aiProvider ?? null,
      savedModel: adult.aiModel ?? null,
    });
  }

  const def = providerById(provider);
  if (!def) {
    return Response.json({ error: "Unknown provider." }, { status: 400 });
  }

  const result = await fetchProviderModels(provider, key);
  if (!result) {
    return Response.json({
      provider,
      models: def.defaultModels,
      source: "default",
      error: `No ${def.envKey} configured yet. Showing built-in models — paste a key to load the live list.`,
    });
  }
  return Response.json({ provider, ...result });
}

/**
 * POST /api/ai/models — save the parent's chosen provider ID and model ID
 * (no API key is stored in the database; keys always come from server env vars).
 */
export async function POST(request: Request) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const providerId = typeof body.provider === "string" ? body.provider.trim() : "";
  const modelId = typeof body.model === "string" ? body.model.trim().slice(0, 140) : "";

  const def = providerById(providerId);
  if (!def) {
    return Response.json({ error: "Unknown AI provider." }, { status: 400 });
  }
  const chosenModel = modelId || def.defaultModel;

  await db
    .update(adultUsers)
    .set({ aiProvider: def.id, aiModel: chosenModel })
    .where(eq(adultUsers.id, adult.id));

  return Response.json({ ok: true, provider: def.id, model: chosenModel });
}
