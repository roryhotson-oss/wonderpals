import { randomInt } from "node:crypto";
import type { DifficultyId, StageId, SubjectId } from "@/lib/constants";

export type GeneratedPuzzle = {
  title: string;
  subject: string;
  stage: string;
  difficulty: string;
  prompt: string;
  choices: string[];
  correctAnswer: string;
  explanation: string;
};

type Question = {
  prompt: string;
  answer: string;
  options: string[];
  explanation: string;
};

const pick = <T,>(items: T[]): T => items[randomInt(items.length)]!;
const num = (min: number, max: number) => randomInt(min, max + 1);

function shuffledChoices(answer: string, distractors: string[]): string[] {
  const choices = [answer, ...distractors.filter((value) => value !== answer)].filter(
    (value, index, array) => array.indexOf(value) === index,
  );
  for (let i = choices.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [choices[i], choices[j]] = [choices[j]!, choices[i]!];
  }
  return choices;
}

function numericChoices(answer: number, spread = 3): string[] {
  const distractors = new Set<number>();
  while (distractors.size < 3) {
    const offset = num(1, spread) * (Math.random() > 0.5 ? 1 : -1);
    const candidate = answer + offset;
    if (candidate > 0 && candidate !== answer) distractors.add(candidate);
  }
  return shuffledChoices(String(answer), [...distractors].map(String));
}

function mathQuestion(stage: StageId, difficulty: DifficultyId): Question {
  const boost = difficulty === "challenge" ? 3 : difficulty === "explorer" ? 1 : 0;
  if (stage === "early") {
    const a = num(2, 9 + boost);
    const b = num(1, 8);
    if (Math.random() > 0.5) {
      const answer = a + b;
      return {
        prompt: `Mia has ${a} red apples and ${b} green apples. How many apples does she have altogether?`,
        answer: String(answer),
        options: numericChoices(answer),
        explanation: `Start with ${a} and count on ${b}: ${a} + ${b} = ${answer}.`,
      };
    }
    const answer = a - 1 > 0 ? a - 1 : a;
    return {
      prompt: `What number comes just before ${answer + 1} on the number line?`,
      answer: String(answer),
      options: numericChoices(answer),
      explanation: `Counting backwards, ${answer + 1} minus 1 is ${answer}.`,
    };
  }
  if (stage === "junior") {
    const a = num(3, 9 + boost);
    const b = num(2, 9);
    if (Math.random() > 0.5) {
      const answer = a * b;
      return {
        prompt: `There are ${a} baskets with ${b} oranges in each. How many oranges are there?`,
        answer: String(answer),
        options: numericChoices(answer, 8),
        explanation: `${a} groups of ${b} is ${a} × ${b} = ${answer}.`,
      };
    }
    const answer = a;
    return {
      prompt: `Solve: ${a * b} ÷ ${b} = ?`,
      answer: String(answer),
      options: numericChoices(answer, 4),
      explanation: `Division shares ${a * b} into ${b} equal groups, giving ${answer}.`,
    };
  }
  if (stage === "middle") {
    const base = num(2, 10 + boost) * 2;
    if (Math.random() > 0.5) {
      const answer = base / 2;
      return {
        prompt: `What is 1/2 of ${base}?`,
        answer: String(answer),
        options: numericChoices(answer, 6),
        explanation: `A half means divide by 2, so ${base} ÷ 2 = ${answer}.`,
      };
    }
    const x = num(3, 15 + boost);
    const add = num(4, 20);
    return {
      prompt: `Solve for x: x + ${add} = ${x + add}`,
      answer: String(x),
      options: numericChoices(x, 5),
      explanation: `Subtract ${add} from both sides: x = ${x + add} − ${add} = ${x}.`,
    };
  }
  const x = num(3, 14 + boost);
  const multiplier = num(2, 6);
  const offset = num(2, 15);
  if (Math.random() > 0.5) {
    return {
      prompt: `Solve for x: ${multiplier}x + ${offset} = ${multiplier * x + offset}`,
      answer: String(x),
      options: numericChoices(x, 5),
      explanation: `Subtract ${offset}, then divide by ${multiplier}: x = ${x}.`,
    };
  }
  const percent = pick([10, 20, 25, 50]);
  const value = pick([40, 60, 80, 120, 200]);
  const answer = (percent * value) / 100;
  return {
    prompt: `What is ${percent}% of ${value}?`,
    answer: String(answer),
    options: numericChoices(answer, Math.max(4, Math.round(answer / 3))),
    explanation: `${percent}% means ${percent}/100, so (${percent}/100) × ${value} = ${answer}.`,
  };
}

const TEXT_QUESTIONS: Record<Exclude<SubjectId, "maths" | "general">, Record<StageId, Question[]>> = {
  english: {
    early: [
      { prompt: "Which word rhymes with 'cat'?", answer: "hat", options: ["hat", "dog", "sun", "pen"], explanation: "Cat and hat end with the same '-at' sound." },
      { prompt: "Which one is a plural word for more than one cat?", answer: "cats", options: ["cats", "cat", "cating", "cat's"], explanation: "We usually add -s to make a word plural." },
      { prompt: "Which letter sound starts 'butterfly'?", answer: "b", options: ["b", "d", "m", "s"], explanation: "Butterfly begins with the /b/ sound." },
    ],
    junior: [
      { prompt: "Which word is the opposite of 'brave'?", answer: "fearful", options: ["fearful", "bold", "strong", "happy"], explanation: "'Brave' means showing courage; 'fearful' means feeling afraid." },
      { prompt: "Choose the past tense of 'jump'.", answer: "jumped", options: ["jumped", "jumping", "jumps", "jump"], explanation: "Regular verbs usually add -ed for the past tense." },
      { prompt: "Find the noun: 'The bright kite danced above the trees.'", answer: "kite", options: ["kite", "bright", "danced", "above"], explanation: "A noun names a thing, place or person. Kite is the thing." },
    ],
    middle: [
      { prompt: "Which word is closest in meaning to 'enormous'?", answer: "huge", options: ["huge", "tiny", "quiet", "quick"], explanation: "'Enormous' and 'huge' both mean very big." },
      { prompt: "Choose the correct homophone: 'The wind ___ through the trees.'", answer: "blew", options: ["blew", "blue", "blu", "blowed"], explanation: "'Blew' is the past tense of blow; 'blue' is a colour." },
      { prompt: "What kind of word is 'carefully' in 'She carefully opened the box'?", answer: "adverb", options: ["adverb", "noun", "adjective", "pronoun"], explanation: "Carefully describes how the verb 'opened' happened, so it is an adverb." },
    ],
    teen: [
      { prompt: "'The classroom was a zoo' is an example of what?", answer: "metaphor", options: ["metaphor", "simile", "alliteration", "hyperbole"], explanation: "A metaphor says one thing is another without using like or as." },
      { prompt: "Which sentence uses the active voice?", answer: "The scientist measured the temperature.", options: ["The scientist measured the temperature.", "The temperature was measured by the scientist.", "The temperature had been measured.", "Measurement of the temperature occurred."], explanation: "In active voice, the subject does the action directly." },
      { prompt: "What does 'reluctantly' suggest about a character's action?", answer: "They hesitate", options: ["They hesitate", "They are excited", "They hurry", "They forget"], explanation: "'Reluctantly' means unwillingly or with hesitation." },
    ],
  },
  science: {
    early: [
      { prompt: "Which sense helps you notice a rainbow?", answer: "sight", options: ["sight", "taste", "smell", "hearing"], explanation: "Your eyes use sight to see colours." },
      { prompt: "What does a seed need to start growing?", answer: "water", options: ["water", "moonlight", "a shoe", "a pencil"], explanation: "Seeds need water, warmth and air to germinate." },
      { prompt: "Which animal is a mammal?", answer: "dolphin", options: ["dolphin", "shark", "octopus", "goldfish"], explanation: "Dolphins breathe air and feed their babies milk." },
    ],
    junior: [
      { prompt: "What is water called when it turns into a gas?", answer: "water vapour", options: ["water vapour", "ice", "steam engine", "dew"], explanation: "Evaporation turns liquid water into water vapour." },
      { prompt: "Which part of a plant takes in water from soil?", answer: "roots", options: ["roots", "petals", "leaves", "seeds"], explanation: "Roots absorb water and nutrients and anchor the plant." },
      { prompt: "Which planet is known as the Red Planet?", answer: "Mars", options: ["Mars", "Venus", "Jupiter", "Mercury"], explanation: "Iron-rich dust gives Mars its reddish colour." },
    ],
    middle: [
      { prompt: "In a food chain, what is a rabbit that eats grass called?", answer: "primary consumer", options: ["primary consumer", "producer", "decomposer", "top predator"], explanation: "An animal that eats producers is a primary consumer." },
      { prompt: "Which material is a good electrical conductor?", answer: "copper", options: ["copper", "rubber", "glass", "wood"], explanation: "Metals such as copper let electric charge move easily." },
      { prompt: "Which force pulls objects toward Earth?", answer: "gravity", options: ["gravity", "magnetism", "friction", "buoyancy"], explanation: "Gravity is the attraction between masses, including Earth and objects near it." },
    ],
    teen: [
      { prompt: "Which organelle produces most of a cell's usable energy?", answer: "mitochondrion", options: ["mitochondrion", "nucleus", "ribosome", "cell wall"], explanation: "Mitochondria release energy from food through respiration." },
      { prompt: "Rust forming on iron is an example of what?", answer: "chemical change", options: ["chemical change", "physical change", "melting", "dissolving"], explanation: "A new substance, iron oxide, forms during rusting." },
      { prompt: "What happens to the current in a series circuit if one bulb breaks?", answer: "It stops everywhere", options: ["It stops everywhere", "It doubles", "Only one bulb stays on", "Nothing changes"], explanation: "A break opens the single loop, so current cannot flow anywhere." },
    ],
  },
  logic: {
    early: [
      { prompt: "What comes next: red, blue, red, blue, red, ...?", answer: "blue", options: ["blue", "red", "green", "yellow"], explanation: "The pattern repeats red, blue." },
      { prompt: "Which one does not belong: apple, banana, carrot, pear?", answer: "carrot", options: ["carrot", "apple", "banana", "pear"], explanation: "The others are fruits; a carrot is a vegetable." },
      { prompt: "Count by twos: 2, 4, 6, ... what comes next?", answer: "8", options: ["8", "7", "9", "10"], explanation: "Adding 2 each time gives 2, 4, 6, 8." },
    ],
    junior: [
      { prompt: "What comes next in the sequence: 3, 6, 9, 12, ...?", answer: "15", options: ["15", "14", "16", "18"], explanation: "The rule is add 3." },
      { prompt: "A shape has 4 equal sides and 4 right angles. What is it?", answer: "square", options: ["square", "triangle", "circle", "hexagon"], explanation: "A square has four equal sides and four square corners." },
      { prompt: "If all Zips are Zaps and Bip is a Zip, what else is Bip?", answer: "a Zap", options: ["a Zap", "a Zip only", "a circle", "not a Zap"], explanation: "Every Zip belongs to the Zap group, so Bip must be a Zap." },
    ],
    middle: [
      { prompt: "What comes next: 1, 2, 4, 8, 16, ...?", answer: "32", options: ["32", "24", "20", "30"], explanation: "Each number doubles." },
      { prompt: "If A = 1, B = 2, C = 3, what does 'CAB' spell in numbers?", answer: "312", options: ["312", "123", "321", "213"], explanation: "C = 3, A = 1, B = 2, so CAB is 312." },
      { prompt: "Three friends share 24 stickers equally. How many each?", answer: "8", options: ["8", "6", "12", "9"], explanation: "24 ÷ 3 = 8." },
    ],
    teen: [
      { prompt: "A fair coin is flipped once. What is the probability of heads?", answer: "1/2", options: ["1/2", "1/4", "1/3", "1"], explanation: "There are two equally likely outcomes and one is heads." },
      { prompt: "What comes next: 2, 3, 5, 8, 12, 17, ...?", answer: "23", options: ["23", "22", "24", "25"], explanation: "The gaps increase by 1: +1, +2, +3, +4, +5, then +6." },
      { prompt: "If p → q is true and p is true, what must be true?", answer: "q", options: ["q", "not q", "not p", "neither"], explanation: "Modus ponens: when the condition and implication hold, the conclusion holds." },
    ],
  },
};

export function generatePuzzle(
  subjectInput: string,
  stageInput: string,
  difficultyInput: string,
): GeneratedPuzzle {
  const subject = (["maths", "english", "science", "logic"].includes(subjectInput)
    ? subjectInput
    : "logic") as Exclude<SubjectId, "general">;
  const stage = (["early", "junior", "middle", "teen"].includes(stageInput)
    ? stageInput
    : "early") as StageId;
  const difficulty = (["starter", "explorer", "challenge"].includes(difficultyInput)
    ? difficultyInput
    : "starter") as DifficultyId;
  const question =
    subject === "maths"
      ? mathQuestion(stage, difficulty)
      : pick(TEXT_QUESTIONS[subject][stage]);
  const label = subject.charAt(0).toUpperCase() + subject.slice(1);
  return {
    title: `${label} ${difficulty === "challenge" ? "challenge" : "quest"}`,
    subject,
    stage,
    difficulty,
    prompt: question.prompt,
    choices: shuffledChoices(question.answer, question.options),
    correctAnswer: question.answer,
    explanation: question.explanation,
  };
}
