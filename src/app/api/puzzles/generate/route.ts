import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { puzzles } from "@/db/schema";
import { getSessionAdult } from "@/lib/auth";
import { isAllowedSubject } from "@/lib/constants";
import { generatePuzzle } from "@/lib/puzzle-generator";
import { getOwnedKid } from "@/lib/state";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const kidId = typeof body.kidId === "string" ? body.kidId : "";
    const kid = await getOwnedKid(adult.id, kidId);
    if (!kid) return Response.json({ error: "Child profile not found" }, { status: 404 });
    if (!kid.puzzlesEnabled) return Response.json({ error: "Puzzles are switched off by your parent." }, { status: 403 });
    const subject = typeof body.subject === "string" ? body.subject : "maths";
    if (!isAllowedSubject(kid, subject) || subject === "general") {
      return Response.json({ error: "Choose an enabled subject first." }, { status: 403 });
    }
    const generated = generatePuzzle(
      subject,
      typeof body.stage === "string" ? body.stage : kid.stage,
      typeof body.difficulty === "string" ? body.difficulty : "starter",
    );
    const [item] = await db
      .insert(puzzles)
      .values({ ...generated, adultId: adult.id, slug: `gen-${randomUUID()}`, isActive: true })
      .returning();
    if (!item) return Response.json({ error: "Could not make a puzzle" }, { status: 500 });
    return Response.json({
      puzzle: {
        id: item.id,
        adultId: item.adultId,
        slug: item.slug,
        title: item.title,
        subject: item.subject,
        stage: item.stage,
        difficulty: item.difficulty,
        prompt: item.prompt,
        choices: item.choices,
        isActive: item.isActive,
        explanation: "",
        correctAnswer: "",
        createdAt: item.createdAt.toISOString(),
      },
    });
  } catch {
    return Response.json({ error: "Could not generate a puzzle" }, { status: 500 });
  }
}
