import { randomUUID } from "node:crypto";
import { db, pool } from "@/db";
import { adultUsers, characters, kidProfiles, puzzles } from "@/db/schema";
import { eq, isNull } from "drizzle-orm";
import { STAGES, stageForAge } from "@/lib/constants";
import { generatePuzzle } from "@/lib/puzzle-generator";
import { hashPassword } from "@/lib/password";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";

export { DEMO_EMAIL, DEMO_PASSWORD };

const seedCharacters = [
  {
    slug: "buster",
    name: "Buster",
    tagline: "Brave, bouncy and brilliant at sums",
    imageUrl: "/characters/buster.jpg",
    color: "#fcd34d",
    accent: "#f59e0b",
    voicePitch: 1,
  },
  {
    slug: "nova",
    name: "Nova",
    tagline: "A wise owl who loves big questions",
    imageUrl: "/characters/nova.jpg",
    color: "#c4b5fd",
    accent: "#8b5cf6",
    voicePitch: 2,
  },
  {
    slug: "pip",
    name: "Pip",
    tagline: "A pocket robot for puzzles and patterns",
    imageUrl: "/characters/pip.jpg",
    color: "#6ee7b7",
    accent: "#10b981",
    voicePitch: 1,
  },
  {
    slug: "ember",
    name: "Ember",
    tagline: "A story-loving dragon with gentle ideas",
    imageUrl: "/characters/ember.jpg",
    color: "#fda4af",
    accent: "#f43f5e",
    voicePitch: 2,
  },
];

async function ensureTables() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS adult_users (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      email text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      ai_provider text,
      ai_model text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE adult_users ADD COLUMN IF NOT EXISTS ai_provider text;
    ALTER TABLE adult_users ADD COLUMN IF NOT EXISTS ai_model text;
    CREATE TABLE IF NOT EXISTS auth_sessions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      adult_id uuid NOT NULL REFERENCES adult_users(id) ON DELETE CASCADE,
      token text NOT NULL UNIQUE,
      expires_at timestamptz NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS kid_profiles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      adult_id uuid NOT NULL REFERENCES adult_users(id) ON DELETE CASCADE,
      name text NOT NULL,
      age integer NOT NULL DEFAULT 7,
      stage text NOT NULL DEFAULT 'early',
      character_id uuid,
      xp integer NOT NULL DEFAULT 0,
      daily_minutes integer NOT NULL DEFAULT 30,
      ai_chat_enabled boolean NOT NULL DEFAULT true,
      voice_input_enabled boolean NOT NULL DEFAULT true,
      voice_output_enabled boolean NOT NULL DEFAULT true,
      puzzles_enabled boolean NOT NULL DEFAULT true,
      maths_enabled boolean NOT NULL DEFAULT true,
      english_enabled boolean NOT NULL DEFAULT true,
      science_enabled boolean NOT NULL DEFAULT true,
      logic_enabled boolean NOT NULL DEFAULT true,
      character_switch_enabled boolean NOT NULL DEFAULT true,
      safe_mode boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS characters (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      adult_id uuid REFERENCES adult_users(id) ON DELETE CASCADE,
      slug text NOT NULL UNIQUE,
      name text NOT NULL,
      tagline text NOT NULL DEFAULT 'Curious learning buddy',
      image_url text NOT NULL DEFAULT '/characters/buster.jpg',
      color text NOT NULL DEFAULT '#fbbf24',
      accent text NOT NULL DEFAULT '#f59e0b',
      voice_pitch integer NOT NULL DEFAULT 1,
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS puzzles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      adult_id uuid REFERENCES adult_users(id) ON DELETE CASCADE,
      slug text NOT NULL UNIQUE,
      title text NOT NULL,
      subject text NOT NULL DEFAULT 'maths',
      stage text NOT NULL DEFAULT 'early',
      difficulty text NOT NULL DEFAULT 'starter',
      prompt text NOT NULL,
      choices text[] NOT NULL,
      correct_answer text NOT NULL,
      explanation text NOT NULL DEFAULT 'Great thinking!',
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS chat_messages (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      adult_id uuid NOT NULL REFERENCES adult_users(id) ON DELETE CASCADE,
      kid_id uuid NOT NULL REFERENCES kid_profiles(id) ON DELETE CASCADE,
      character_id uuid,
      role text NOT NULL,
      content text NOT NULL,
      subject text NOT NULL DEFAULT 'general',
      source text NOT NULL DEFAULT 'text',
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS puzzle_attempts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      adult_id uuid NOT NULL REFERENCES adult_users(id) ON DELETE CASCADE,
      kid_id uuid NOT NULL REFERENCES kid_profiles(id) ON DELETE CASCADE,
      puzzle_id uuid NOT NULL REFERENCES puzzles(id) ON DELETE CASCADE,
      answer text NOT NULL,
      correct boolean NOT NULL DEFAULT false,
      xp_earned integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
}

async function runSeed() {
  await ensureTables();
  const [insertedAdult] = await db
    .insert(adultUsers)
    .values({ name: "Alex Morgan", email: DEMO_EMAIL, passwordHash: hashPassword(DEMO_PASSWORD) })
    .onConflictDoNothing({ target: adultUsers.email })
    .returning();
  const demo =
    insertedAdult ??
    (await db.select().from(adultUsers).where(eq(adultUsers.email, DEMO_EMAIL)).limit(1))[0];
  if (!demo) return;

  for (const character of seedCharacters) {
    await db
      .insert(characters)
      .values({ ...character, adultId: null, isActive: true })
      .onConflictDoNothing({ target: characters.slug });
  }
  const globalCharacters = await db.select().from(characters).where(isNull(characters.adultId));

  const existingPuzzles = await db.select({ id: puzzles.id }).from(puzzles).where(isNull(puzzles.adultId)).limit(1);
  if (existingPuzzles.length === 0) {
    const values = STAGES.flatMap((stage) =>
      ["maths", "english", "science", "logic"].flatMap((subject) =>
        (["starter", "explorer"] as const).map((difficulty, index) => {
          const generated = generatePuzzle(subject, stage.id, difficulty);
          return {
            ...generated,
            adultId: null,
            slug: `seed-${subject}-${stage.id}-${index}`,
            isActive: true,
          };
        }),
      ),
    );
    for (const value of values) {
      await db.insert(puzzles).values(value).onConflictDoNothing({ target: puzzles.slug });
    }
  }

  const existingKids = await db.select({ id: kidProfiles.id }).from(kidProfiles).where(eq(kidProfiles.adultId, demo.id)).limit(1);
  if (existingKids.length === 0) {
    const buster = globalCharacters.find((character) => character.slug === "buster");
    const nova = globalCharacters.find((character) => character.slug === "nova");
    await db.insert(kidProfiles).values([
      {
        adultId: demo.id,
        name: "Mia",
        age: 6,
        stage: stageForAge(6),
        characterId: buster?.id ?? null,
        xp: 42,
      },
      {
        adultId: demo.id,
        name: "Leo",
        age: 10,
        stage: stageForAge(10),
        characterId: nova?.id ?? null,
        xp: 118,
      },
    ]);
    await db.insert(puzzles).values({
      adultId: demo.id,
      slug: `family-${randomUUID()}`,
      title: "Mia's favourite shape hunt",
      subject: "logic",
      stage: "early",
      difficulty: "starter",
      prompt: "I have 3 sides and 3 corners. What am I?",
      choices: ["triangle", "circle", "square", "star"],
      correctAnswer: "triangle",
      explanation: "A triangle has three straight sides and three corners.",
    });
  }
}

const globalSeed = globalThis as typeof globalThis & { __wonderSeedPromise?: Promise<void> };

export async function ensureSeed(): Promise<void> {
  if (!globalSeed.__wonderSeedPromise) {
    globalSeed.__wonderSeedPromise = runSeed().catch((error) => {
      globalSeed.__wonderSeedPromise = undefined;
      throw error;
    });
  }
  await globalSeed.__wonderSeedPromise;
}
