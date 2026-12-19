import { db } from "@/db";
import { kidProfiles, puzzleAttempts } from "@/db/schema";
import { getSessionAdult } from "@/lib/auth";
import { isAllowedSubject, normalizeAnswer } from "@/lib/constants";
import { getOwnedKid, getVisiblePuzzle } from "@/lib/state";
import { eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const kidId = typeof body.kidId === "string" ? body.kidId : "";
    const puzzleId = typeof body.puzzleId === "string" ? body.puzzleId : "";
    const answer = typeof body.answer === "string" ? body.answer.trim().slice(0, 300) : "";
    const kid = await getOwnedKid(adult.id, kidId);
    if (!kid) return Response.json({ error: "Child profile not found" }, { status: 404 });
    const puzzle = await getVisiblePuzzle(adult.id, puzzleId);
    if (!puzzle) return Response.json({ error: "Puzzle not found" }, { status: 404 });
    if (!kid.puzzlesEnabled) return Response.json({ error: "Puzzles are switched off by your parent." }, { status: 403 });
    if (!isAllowedSubject(kid, puzzle.subject)) return Response.json({ error: "This subject is switched off by your parent." }, { status: 403 });
    if (!answer) return Response.json({ error: "Choose an answer first." }, { status: 400 });

    const correct = normalizeAnswer(answer) === normalizeAnswer(puzzle.correctAnswer);
    const xpEarned = correct ? (puzzle.difficulty === "challenge" ? 15 : puzzle.difficulty === "explorer" ? 10 : 5) : 0;
    await db.insert(puzzleAttempts).values({ adultId: adult.id, kidId: kid.id, puzzleId: puzzle.id, answer, correct, xpEarned });
    if (correct) await db.update(kidProfiles).set({ xp: kid.xp + xpEarned }).where(eq(kidProfiles.id, kid.id));
    return Response.json({
      correct,
      xpEarned,
      explanation: correct ? puzzle.explanation : "Not quite! Try again — look for the clue in the question.",
      correctAnswer: correct ? puzzle.correctAnswer : null,
      xp: kid.xp + xpEarned,
    });
  } catch {
    return Response.json({ error: "Could not check the answer" }, { status: 500 });
  }
}
