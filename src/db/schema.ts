import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const adultUsers = pgTable("adult_users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  aiProvider: text("ai_provider"),
  aiModel: text("ai_model"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const authSessions = pgTable("auth_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  adultId: uuid("adult_id")
    .notNull()
    .references(() => adultUsers.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const kidProfiles = pgTable("kid_profiles", {
  id: uuid("id").primaryKey().defaultRandom(),
  adultId: uuid("adult_id")
    .notNull()
    .references(() => adultUsers.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  age: integer("age").notNull().default(7),
  stage: text("stage").notNull().default("early"),
  characterId: uuid("character_id"),
  xp: integer("xp").notNull().default(0),
  dailyMinutes: integer("daily_minutes").notNull().default(30),
  aiChatEnabled: boolean("ai_chat_enabled").notNull().default(true),
  voiceInputEnabled: boolean("voice_input_enabled").notNull().default(true),
  voiceOutputEnabled: boolean("voice_output_enabled").notNull().default(true),
  puzzlesEnabled: boolean("puzzles_enabled").notNull().default(true),
  mathsEnabled: boolean("maths_enabled").notNull().default(true),
  englishEnabled: boolean("english_enabled").notNull().default(true),
  scienceEnabled: boolean("science_enabled").notNull().default(true),
  logicEnabled: boolean("logic_enabled").notNull().default(true),
  characterSwitchEnabled: boolean("character_switch_enabled").notNull().default(true),
  safeMode: boolean("safe_mode").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const characters = pgTable("characters", {
  id: uuid("id").primaryKey().defaultRandom(),
  adultId: uuid("adult_id").references(() => adultUsers.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  tagline: text("tagline").notNull().default("Curious learning buddy"),
  imageUrl: text("image_url").notNull().default("/characters/buster.jpg"),
  color: text("color").notNull().default("#fbbf24"),
  accent: text("accent").notNull().default("#f59e0b"),
  voicePitch: integer("voice_pitch").notNull().default(1),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const puzzles = pgTable("puzzles", {
  id: uuid("id").primaryKey().defaultRandom(),
  adultId: uuid("adult_id").references(() => adultUsers.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subject: text("subject").notNull().default("maths"),
  stage: text("stage").notNull().default("early"),
  difficulty: text("difficulty").notNull().default("starter"),
  prompt: text("prompt").notNull(),
  choices: text("choices").array().notNull(),
  correctAnswer: text("correct_answer").notNull(),
  explanation: text("explanation").notNull().default("Great thinking!"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const chatMessages = pgTable("chat_messages", {
  id: uuid("id").primaryKey().defaultRandom(),
  adultId: uuid("adult_id")
    .notNull()
    .references(() => adultUsers.id, { onDelete: "cascade" }),
  kidId: uuid("kid_id")
    .notNull()
    .references(() => kidProfiles.id, { onDelete: "cascade" }),
  characterId: uuid("character_id"),
  role: text("role").notNull(),
  content: text("content").notNull(),
  subject: text("subject").notNull().default("general"),
  source: text("source").notNull().default("text"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const puzzleAttempts = pgTable("puzzle_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  adultId: uuid("adult_id")
    .notNull()
    .references(() => adultUsers.id, { onDelete: "cascade" }),
  kidId: uuid("kid_id")
    .notNull()
    .references(() => kidProfiles.id, { onDelete: "cascade" }),
  puzzleId: uuid("puzzle_id")
    .notNull()
    .references(() => puzzles.id, { onDelete: "cascade" }),
  answer: text("answer").notNull(),
  correct: boolean("correct").notNull().default(false),
  xpEarned: integer("xp_earned").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
