import { randomUUID } from "node:crypto";
import type { EntityKind } from "@/lib/constants";

export type Body = Record<string, unknown>;

const validStages = ["early", "junior", "middle", "teen"];
const validSubjects = ["maths", "english", "science", "logic"];
const validDifficulties = ["starter", "explorer", "challenge"];

export function str(value: unknown, fallback = "", max = 3000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : fallback;
}
export function bool(value: unknown, fallback = false): boolean {
  return typeof value === "boolean" ? value : fallback;
}
export function int(value: unknown, fallback: number, min: number, max: number): number {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, Math.round(parsed))) : fallback;
}
export function stage(value: unknown): string {
  const v = str(value, "early", 30);
  return validStages.includes(v) ? v : "early";
}
export function subject(value: unknown): string {
  const v = str(value, "maths", 30);
  return validSubjects.includes(v) ? v : "maths";
}
export function difficulty(value: unknown): string {
  const v = str(value, "starter", 30);
  return validDifficulties.includes(v) ? v : "starter";
}
export function slug(value: unknown, fallbackName: string): string {
  const base =
    str(value, "", 60)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") ||
    fallbackName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") ||
    "item";
  return `${base}-${randomUUID().slice(0, 8)}`;
}
export function choices(value: unknown): string[] {
  const raw = Array.isArray(value)
    ? value.map((entry) => String(entry).trim())
    : typeof value === "string"
      ? value.split(/[\n,]/).map((entry) => entry.trim())
      : [];
  return raw.filter(Boolean).slice(0, 6).map((entry) => entry.slice(0, 200));
}

const BOOLEAN_KID_KEYS = [
  "aiChatEnabled",
  "voiceInputEnabled",
  "voiceOutputEnabled",
  "puzzlesEnabled",
  "mathsEnabled",
  "englishEnabled",
  "scienceEnabled",
  "logicEnabled",
  "characterSwitchEnabled",
  "safeMode",
] as const;

type BooleanKidKey = (typeof BOOLEAN_KID_KEYS)[number];

export function kidCreate(body: Body, adultId: string) {
  const name = str(body.name, "", 60) || "Explorer";
  const age = int(body.age, 7, 5, 15);
  const values: Record<string, unknown> = {
    adultId,
    name,
    age,
    stage: body.stage === undefined ? (age <= 7 ? "early" : age <= 9 ? "junior" : age <= 12 ? "middle" : "teen") : stage(body.stage),
    characterId: typeof body.characterId === "string" && body.characterId ? body.characterId : null,
    dailyMinutes: int(body.dailyMinutes, 30, 5, 180),
  };
  for (const key of BOOLEAN_KID_KEYS) {
    values[key] = body[key] === undefined ? true : bool(body[key], true);
  }
  return values;
}

export function kidPatch(body: Body): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  if (body.name !== undefined) values.name = str(body.name, "Explorer", 60) || "Explorer";
  if (body.age !== undefined) values.age = int(body.age, 7, 5, 15);
  if (body.stage !== undefined) values.stage = stage(body.stage);
  if (body.characterId !== undefined) values.characterId = typeof body.characterId === "string" && body.characterId ? body.characterId : null;
  if (body.dailyMinutes !== undefined) values.dailyMinutes = int(body.dailyMinutes, 30, 5, 180);
  for (const key of BOOLEAN_KID_KEYS as readonly BooleanKidKey[]) {
    if (body[key] !== undefined) values[key] = bool(body[key], true);
  }
  return values;
}

export function puzzleCreate(body: Body, adultId: string) {
  const list = choices(body.choices);
  const answer = str(body.correctAnswer, "", 200);
  const title = str(body.title, "", 120) || "New puzzle";
  return {
    adultId,
    slug: slug(null, title),
    title,
    subject: subject(body.subject),
    stage: stage(body.stage),
    difficulty: difficulty(body.difficulty),
    prompt: str(body.prompt, "", 1000) || "What is the answer?",
    choices: list.length >= 2 ? list : ["Yes", "No"],
    correctAnswer: answer || (list[0] ?? "Yes"),
    explanation: str(body.explanation, "Great thinking!", 1000),
    isActive: body.isActive === undefined ? true : bool(body.isActive, true),
  };
}

export function puzzlePatch(body: Body) {
  const values: Record<string, unknown> = {};
  if (body.title !== undefined) values.title = str(body.title, "Puzzle", 120);
  if (body.subject !== undefined) values.subject = subject(body.subject);
  if (body.stage !== undefined) values.stage = stage(body.stage);
  if (body.difficulty !== undefined) values.difficulty = difficulty(body.difficulty);
  if (body.prompt !== undefined) values.prompt = str(body.prompt, "", 1000);
  if (body.choices !== undefined) values.choices = choices(body.choices);
  if (body.correctAnswer !== undefined) values.correctAnswer = str(body.correctAnswer, "", 200);
  if (body.explanation !== undefined) values.explanation = str(body.explanation, "", 1000);
  if (body.isActive !== undefined) values.isActive = bool(body.isActive, true);
  return values;
}

export function characterCreate(body: Body, adultId: string) {
  const name = str(body.name, "", 60) || "New Pal";
  return {
    adultId,
    slug: slug(null, name),
    name,
    tagline: str(body.tagline, "A curious learning buddy", 160),
    imageUrl: str(body.imageUrl, "/characters/buster.jpg", 500),
    color: str(body.color, "#fcd34d", 30),
    accent: str(body.accent, "#f59e0b", 30),
    voicePitch: int(body.voicePitch, 1, 0, 3),
    isActive: body.isActive === undefined ? true : bool(body.isActive, true),
  };
}

export function characterPatch(body: Body) {
  const values: Record<string, unknown> = {};
  if (body.name !== undefined) values.name = str(body.name, "Pal", 60);
  if (body.tagline !== undefined) values.tagline = str(body.tagline, "", 160);
  if (body.imageUrl !== undefined) values.imageUrl = str(body.imageUrl, "/characters/buster.jpg", 500);
  if (body.color !== undefined) values.color = str(body.color, "#fcd34d", 30);
  if (body.accent !== undefined) values.accent = str(body.accent, "#f59e0b", 30);
  if (body.voicePitch !== undefined) values.voicePitch = int(body.voicePitch, 1, 0, 3);
  if (body.isActive !== undefined) values.isActive = bool(body.isActive, true);
  return values;
}

export function isEntity(value: string): value is EntityKind {
  return value === "kids" || value === "puzzles" || value === "characters";
}

export const ENTITY_LABELS: Record<EntityKind, { singular: string; plural: string; emoji: string; description: string }> = {
  kids: { singular: "Child profile", plural: "Child profiles", emoji: "🧒", description: "Ages, learning stages, characters and permissions" },
  puzzles: { singular: "Puzzle", plural: "Puzzle library", emoji: "🧩", description: "Maths, English, science and logic questions" },
  characters: { singular: "Character", plural: "Characters", emoji: "🎭", description: "Mascots, colours, taglines and voice pitch" },
};
