import { db } from "@/db";
import { characters, chatMessages, kidProfiles } from "@/db/schema";
import { getSessionAdult } from "@/lib/auth";
import { isAllowedSubject, STAGES, type Character } from "@/lib/constants";
import { isSafeInput, generateTutorReply, tutorSuggestions, type TutorTurn } from "@/lib/tutor";
import { getOwnedKid } from "@/lib/state";
import { and, asc, desc, eq, gte, isNull, or } from "drizzle-orm";

export const dynamic = "force-dynamic";

function stageIndex(stage: string) {
  const index = STAGES.findIndex((item) => item.id === stage);
  return index < 0 ? 0 : index;
}

export async function POST(request: Request) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });
  try {
    const body = (await request.json()) as Record<string, unknown>;
    const kidId = typeof body.kidId === "string" ? body.kidId : "";
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 1200) : "";
    const subject = typeof body.subject === "string" ? body.subject : "general";
    const requestedStage = typeof body.stage === "string" ? body.stage : "";
    const source = body.source === "voice" ? "voice" : "text";
    const kid = await getOwnedKid(adult.id, kidId);
    if (!kid) return Response.json({ error: "Child profile not found" }, { status: 404 });
    if (!kid.aiChatEnabled) return Response.json({ error: "AI chat is switched off by your parent." }, { status: 403 });
    if (source === "voice" && !kid.voiceInputEnabled) return Response.json({ error: "Microphone is switched off by your parent." }, { status: 403 });
    if (!isAllowedSubject(kid, subject)) return Response.json({ error: `${subject} is switched off by your parent.` }, { status: 403 });
    if (!message) return Response.json({ error: "Say or type something first." }, { status: 400 });

    const profileIndex = stageIndex(kid.stage);
    const selected = stageIndex(requestedStage || kid.stage);
    const stage = STAGES[Math.min(selected, profileIndex + 1)]?.id ?? kid.stage;

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayMessages = await db
      .select({ id: chatMessages.id })
      .from(chatMessages)
      .where(and(eq(chatMessages.kidId, kid.id), gte(chatMessages.createdAt, today)));
    if (todayMessages.length >= kid.dailyMinutes * 4) {
      return Response.json({ reply: "You've done lots of brilliant thinking today! Let's take a little break and come back soon. 🌈", voiceEnabled: kid.voiceOutputEnabled, suggestions: [], usedAI: false, limitReached: true });
    }

    let characterId = kid.characterId;
    if (kid.characterSwitchEnabled && typeof body.characterId === "string" && body.characterId) {
      const [visible] = await db
        .select()
        .from(characters)
        .where(and(eq(characters.id, body.characterId), eq(characters.isActive, true), or(isNull(characters.adultId), eq(characters.adultId, adult.id))))
        .limit(1);
      if (visible) characterId = visible.id;
    }
    const [character] = characterId
      ? await db.select().from(characters).where(eq(characters.id, characterId)).limit(1)
      : [];
    const activeCharacter: Character | null = character
      ? { ...character, createdAt: character.createdAt.toISOString() }
      : null;

    const safe = isSafeInput(message, kid.safeMode);
    await db.insert(chatMessages).values({ adultId: adult.id, kidId: kid.id, characterId: activeCharacter?.id ?? null, role: "user", content: message, subject, source });

    const recent = await db
      .select({ role: chatMessages.role, content: chatMessages.content })
      .from(chatMessages)
      .where(eq(chatMessages.kidId, kid.id))
      .orderBy(desc(chatMessages.createdAt))
      .limit(10);
    const history: TutorTurn[] = recent.reverse().map((turn) => ({
      role: turn.role === "assistant" ? "assistant" : "user",
      content: turn.content,
    }));

    const { reply, usedAI, provider } = safe
      ? await generateTutorReply({
          kid,
          character: activeCharacter,
          subject,
          stage,
          message,
          history,
          preferredProvider: adult.aiProvider,
          preferredModel: adult.aiModel,
        })
      : { reply: "Let's keep our chat safe and cheerful! I can help with maths, words, science, puzzles or a story instead. What shall we explore?", usedAI: false, provider: undefined as string | undefined };

    await db.insert(chatMessages).values({ adultId: adult.id, kidId: kid.id, characterId: activeCharacter?.id ?? null, role: "assistant", content: reply, subject, source: "text" });
    await db.update(kidProfiles).set({ xp: kid.xp + 2 }).where(eq(kidProfiles.id, kid.id));

    return Response.json({
      reply,
      voiceEnabled: kid.voiceOutputEnabled,
      character: activeCharacter,
      suggestions: tutorSuggestions(subject, stage),
      usedAI,
      provider,
    });
  } catch {
    return Response.json({ error: "The learning pal could not answer right now." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const adult = await getSessionAdult();
  if (!adult) return Response.json({ error: "Parent sign-in required" }, { status: 401 });
  const kidId = new URL(request.url).searchParams.get("kidId");
  if (!kidId) return Response.json({ messages: [] });
  const kid = await getOwnedKid(adult.id, kidId);
  if (!kid) return Response.json({ error: "Not found" }, { status: 404 });
  const rows = await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.kidId, kid.id))
    .orderBy(asc(chatMessages.createdAt))
    .limit(200);
  return Response.json({ messages: rows });
}
