import { db } from "@/db";
import {
  characters,
  chatMessages,
  kidProfiles,
  puzzles,
  puzzleAttempts,
} from "@/db/schema";
import { and, desc, eq, isNull, or } from "drizzle-orm";
import type { AppState, Character, ChatMessage, Kid, Puzzle, PuzzleAttempt } from "@/lib/constants";

function toKid(row: typeof kidProfiles.$inferSelect): Kid {
  return { ...row, createdAt: row.createdAt.toISOString() };
}
function toCharacter(row: typeof characters.$inferSelect): Character {
  return { ...row, createdAt: row.createdAt.toISOString() };
}
function toPuzzle(row: typeof puzzles.$inferSelect): Puzzle {
  return { ...row, createdAt: row.createdAt.toISOString() };
}
function toMessage(row: typeof chatMessages.$inferSelect): ChatMessage {
  return { ...row, createdAt: row.createdAt.toISOString() };
}
function toAttempt(row: typeof puzzleAttempts.$inferSelect): PuzzleAttempt {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

export async function loadState(adult: { id: string; name: string; email: string }): Promise<AppState> {
  const [kids, chars, quizRows, messages, attempts] = await Promise.all([
    db.select().from(kidProfiles).where(eq(kidProfiles.adultId, adult.id)).orderBy(kidProfiles.createdAt),
    db
      .select()
      .from(characters)
      .where(or(isNull(characters.adultId), eq(characters.adultId, adult.id)))
      .orderBy(characters.createdAt),
    db
      .select()
      .from(puzzles)
      .where(or(isNull(puzzles.adultId), eq(puzzles.adultId, adult.id)))
      .orderBy(puzzles.createdAt),
    db.select().from(chatMessages).where(eq(chatMessages.adultId, adult.id)).orderBy(desc(chatMessages.createdAt)).limit(120),
    db.select().from(puzzleAttempts).where(eq(puzzleAttempts.adultId, adult.id)).orderBy(desc(puzzleAttempts.createdAt)).limit(200),
  ]);

  return {
    adult,
    kids: kids.map(toKid),
    characters: chars.map(toCharacter),
    puzzles: quizRows.map(toPuzzle),
    messages: messages.map(toMessage),
    attempts: attempts.map(toAttempt),
  };
}

export async function getOwnedKid(adultId: string, kidId: string): Promise<Kid | null> {
  const [row] = await db
    .select()
    .from(kidProfiles)
    .where(and(eq(kidProfiles.id, kidId), eq(kidProfiles.adultId, adultId)))
    .limit(1);
  return row ? toKid(row) : null;
}

export async function getVisiblePuzzle(adultId: string, puzzleId: string): Promise<Puzzle | null> {
  const [row] = await db
    .select()
    .from(puzzles)
    .where(and(eq(puzzles.id, puzzleId), or(isNull(puzzles.adultId), eq(puzzles.adultId, adultId))))
    .limit(1);
  return row ? toPuzzle(row) : null;
}
