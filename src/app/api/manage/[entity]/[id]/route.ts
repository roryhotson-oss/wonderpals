import { db } from "@/db";
import { characters, kidProfiles, puzzles } from "@/db/schema";
import { getSessionAdult } from "@/lib/auth";
import {
  characterPatch,
  isEntity,
  kidPatch,
  puzzlePatch,
  type Body,
} from "@/lib/manage";
import { and, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ entity: string; id: string }> };

export async function PATCH(request: Request, { params }: Params) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });
  const { entity, id } = await params;
  if (!isEntity(entity)) return Response.json({ error: "Unknown collection" }, { status: 404 });
  try {
    const body = (await request.json()) as Body;
    if (entity === "kids") {
      const [item] = await db
        .update(kidProfiles)
        .set(kidPatch(body))
        .where(and(eq(kidProfiles.id, id), eq(kidProfiles.adultId, adult.id)))
        .returning();
      return item ? Response.json({ item }) : Response.json({ error: "Not found" }, { status: 404 });
    }
    if (entity === "puzzles") {
      const [item] = await db
        .update(puzzles)
        .set(puzzlePatch(body))
        .where(and(eq(puzzles.id, id), eq(puzzles.adultId, adult.id)))
        .returning();
      return item ? Response.json({ item }) : Response.json({ error: "Not found or read-only" }, { status: 404 });
    }
    const [item] = await db
      .update(characters)
      .set(characterPatch(body))
      .where(and(eq(characters.id, id), eq(characters.adultId, adult.id)))
      .returning();
    return item ? Response.json({ item }) : Response.json({ error: "Not found or read-only" }, { status: 404 });
  } catch {
    return Response.json({ error: "Could not update this item" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });
  const { entity, id } = await params;
  if (!isEntity(entity)) return Response.json({ error: "Unknown collection" }, { status: 404 });
  try {
    if (entity === "kids") {
      const deleted = await db
        .delete(kidProfiles)
        .where(and(eq(kidProfiles.id, id), eq(kidProfiles.adultId, adult.id)))
        .returning({ id: kidProfiles.id });
      return deleted.length ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
    }
    if (entity === "puzzles") {
      const deleted = await db
        .delete(puzzles)
        .where(and(eq(puzzles.id, id), eq(puzzles.adultId, adult.id)))
        .returning({ id: puzzles.id });
      return deleted.length ? Response.json({ ok: true }) : Response.json({ error: "Not found or read-only" }, { status: 404 });
    }
    const deleted = await db
      .delete(characters)
      .where(and(eq(characters.id, id), eq(characters.adultId, adult.id)))
      .returning({ id: characters.id });
    return deleted.length ? Response.json({ ok: true }) : Response.json({ error: "Not found or read-only" }, { status: 404 });
  } catch {
    return Response.json({ error: "Could not delete this item" }, { status: 500 });
  }
}
