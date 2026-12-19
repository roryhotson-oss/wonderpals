import { db } from "@/db";
import { characters, kidProfiles, puzzles } from "@/db/schema";
import { getSessionAdult } from "@/lib/auth";
import {
  characterCreate,
  isEntity,
  kidCreate,
  puzzleCreate,
  type Body,
} from "@/lib/manage";

export const dynamic = "force-dynamic";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ entity: string }> },
) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });
  const { entity } = await params;
  if (!isEntity(entity)) return Response.json({ error: "Unknown collection" }, { status: 404 });
  try {
    const body = (await request.json()) as Body;
    if (entity === "kids") {
      const [item] = await db.insert(kidProfiles).values(kidCreate(body, adult.id) as typeof kidProfiles.$inferInsert).returning();
      return Response.json({ item }, { status: 201 });
    }
    if (entity === "puzzles") {
      const [item] = await db.insert(puzzles).values(puzzleCreate(body, adult.id)).returning();
      return Response.json({ item }, { status: 201 });
    }
    const [item] = await db.insert(characters).values(characterCreate(body, adult.id)).returning();
    return Response.json({ item }, { status: 201 });
  } catch {
    return Response.json({ error: "Could not save this item" }, { status: 500 });
  }
}
