export type StageId = "early" | "junior" | "middle" | "teen";
export type SubjectId = "maths" | "english" | "science" | "logic" | "general";
export type DifficultyId = "starter" | "explorer" | "challenge";
export type EntityKind = "kids" | "puzzles" | "characters";

export const STAGES: {
  id: StageId;
  label: string;
  ages: string;
  years: string;
  description: string;
  emoji: string;
  color: string;
}[] = [
  {
    id: "early",
    label: "Little Explorers",
    ages: "Ages 5–7",
    years: "Foundation – Year 2",
    description: "Short words, counting, phonics and big imagination.",
    emoji: "🌱",
    color: "#f9a8d4",
  },
  {
    id: "junior",
    label: "Junior Discoverers",
    ages: "Ages 7–9",
    years: "Years 3 – 4",
    description: "Times tables, stories, spelling and first investigations.",
    emoji: "🚀",
    color: "#7dd3fc",
  },
  {
    id: "middle",
    label: "Curious Minds",
    ages: "Ages 9–12",
    years: "Years 5 – 7",
    description: "Fractions, comprehension, experiments and reasoning.",
    emoji: "🔎",
    color: "#c4b5fd",
  },
  {
    id: "teen",
    label: "Big Thinkers",
    ages: "Ages 12–15",
    years: "Years 8 – 10",
    description: "Algebra, analysis, debate and deeper explanations.",
    emoji: "⭐",
    color: "#fcd34d",
  },
];

export const SUBJECTS: { id: SubjectId; label: string; emoji: string; color: string }[] = [
  { id: "maths", label: "Maths", emoji: "🔢", color: "#fde68a" },
  { id: "english", label: "English", emoji: "📚", color: "#bfdbfe" },
  { id: "science", label: "Science", emoji: "🔬", color: "#bbf7d0" },
  { id: "logic", label: "Logic", emoji: "🧩", color: "#e9d5ff" },
  { id: "general", label: "Curiosity", emoji: "✨", color: "#fecdd3" },
];

export const DIFFICULTIES = [
  { id: "starter", label: "Warm up", emoji: "🌤️" },
  { id: "explorer", label: "Explorer", emoji: "🗺️" },
  { id: "challenge", label: "Challenge", emoji: "🏆" },
] as const;

export type Kid = {
  id: string;
  adultId: string;
  name: string;
  age: number;
  stage: string;
  characterId: string | null;
  xp: number;
  dailyMinutes: number;
  aiChatEnabled: boolean;
  voiceInputEnabled: boolean;
  voiceOutputEnabled: boolean;
  puzzlesEnabled: boolean;
  mathsEnabled: boolean;
  englishEnabled: boolean;
  scienceEnabled: boolean;
  logicEnabled: boolean;
  characterSwitchEnabled: boolean;
  safeMode: boolean;
  createdAt?: string;
};

export type Character = {
  id: string;
  adultId: string | null;
  slug: string;
  name: string;
  tagline: string;
  imageUrl: string;
  color: string;
  accent: string;
  voicePitch: number;
  isActive: boolean;
  createdAt?: string;
};

export type Puzzle = {
  id: string;
  adultId: string | null;
  slug: string;
  title: string;
  subject: string;
  stage: string;
  difficulty: string;
  prompt: string;
  choices: string[];
  correctAnswer: string;
  explanation: string;
  isActive: boolean;
  createdAt?: string;
};

export type ChatMessage = {
  id: string;
  adultId: string;
  kidId: string;
  characterId: string | null;
  role: string;
  content: string;
  subject: string;
  source: string;
  createdAt?: string;
};

export type PuzzleAttempt = {
  id: string;
  adultId: string;
  kidId: string;
  puzzleId: string;
  answer: string;
  correct: boolean;
  xpEarned: number;
  createdAt?: string;
};

export type AppState = {
  adult: { id: string; name: string; email: string };
  kids: Kid[];
  characters: Character[];
  puzzles: Puzzle[];
  messages: ChatMessage[];
  attempts: PuzzleAttempt[];
};

export const PERMISSIONS: {
  key: keyof Pick<
    Kid,
    | "aiChatEnabled"
    | "voiceInputEnabled"
    | "voiceOutputEnabled"
    | "puzzlesEnabled"
    | "mathsEnabled"
    | "englishEnabled"
    | "scienceEnabled"
    | "logicEnabled"
    | "characterSwitchEnabled"
    | "safeMode"
  >;
  label: string;
  description: string;
  emoji: string;
  group: "Access" | "Voice" | "Learning" | "Safety";
}[] = [
  { key: "aiChatEnabled", label: "AI chat", description: "Ask questions and get explanations", emoji: "💬", group: "Access" },
  { key: "puzzlesEnabled", label: "Puzzles", description: "Play quizzes and earn stars", emoji: "🧩", group: "Access" },
  { key: "characterSwitchEnabled", label: "Choose characters", description: "Switch between learning pals", emoji: "🎭", group: "Access" },
  { key: "voiceInputEnabled", label: "Microphone", description: "Talk instead of typing", emoji: "🎤", group: "Voice" },
  { key: "voiceOutputEnabled", label: "Spoken answers", description: "Hear the character reply out loud", emoji: "🔊", group: "Voice" },
  { key: "mathsEnabled", label: "Maths", description: "Numbers, shapes and problem solving", emoji: "🔢", group: "Learning" },
  { key: "englishEnabled", label: "English", description: "Words, stories and spelling", emoji: "📚", group: "Learning" },
  { key: "scienceEnabled", label: "Science", description: "Nature, space and experiments", emoji: "🔬", group: "Learning" },
  { key: "logicEnabled", label: "Logic", description: "Patterns, riddles and reasoning", emoji: "🧠", group: "Learning" },
  { key: "safeMode", label: "Strict safe mode", description: "Extra topic filtering and gentle redirects", emoji: "🛡️", group: "Safety" },
];

export type PermissionKey = (typeof PERMISSIONS)[number]["key"];

export function stageForAge(age: number): StageId {
  if (age <= 7) return "early";
  if (age <= 9) return "junior";
  if (age <= 12) return "middle";
  return "teen";
}

export function stageLabel(id: string): string {
  return STAGES.find((stage) => stage.id === id)?.label ?? "Little Explorers";
}

export function subjectLabel(id: string): string {
  return SUBJECTS.find((subject) => subject.id === id)?.label ?? "Curiosity";
}

export function subjectEmoji(id: string): string {
  return SUBJECTS.find((subject) => subject.id === id)?.emoji ?? "✨";
}

export function isAllowedSubject(kid: Kid, subject: string): boolean {
  if (subject === "general") return true;
  if (subject === "maths") return kid.mathsEnabled;
  if (subject === "english") return kid.englishEnabled;
  if (subject === "science") return kid.scienceEnabled;
  if (subject === "logic") return kid.logicEnabled;
  return false;
}

export function normalizeAnswer(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9.\-+/ ]/g, "").replace(/\s+/g, " ");
}
