import { shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** Question banks come in three difficulties. */
export type Band = "middle" | "high" | "senior";

/** Follows the starting levels: Grades 6 to 8, then 9 and 10, then 11 and 12. */
export const bandFor = (level: number): Band => {
  const safe = clampLevel(level);
  return safe <= 3 ? "middle" : safe <= 5 ? "high" : "senior";
};

export type Question = {
  /** Remembered for each student so questions do not repeat too soon. Never change it. */
  id: string;
  prompt: string;
  answer: string;
  wrong: string[];
  hint?: string;
  explanation: string;
};

/** A question with its options in the order they are shown. */
export type Dealt<T extends Question = Question> = T & { options: string[] };

export const deal = <T extends Question>(question: T, rng: Rng = Math.random): Dealt<T> => ({
  ...question,
  options: shuffle(rng, [question.answer, ...question.wrong]),
});

/** Picks what the student has not seen, then what they saw longest ago. `seen` is newest first. */
export function pickFresh<T extends { id: string }>(
  pool: readonly T[],
  seen: readonly string[],
  count: number,
  rng: Rng = Math.random,
): T[] {
  const age = (id: string) => {
    const index = seen.indexOf(id);
    return index === -1 ? seen.length : index;
  };
  return shuffle(rng, pool)
    .sort((a, b) => age(b.id) - age(a.id))
    .slice(0, count);
}

/** The bank questions in some saved answers. Games record them as `detail.question`. */
export const questionsIn = (trials: ReadonlyArray<{ detail?: unknown }>): string[] =>
  trials.flatMap(({ detail }) => {
    const id = (detail as { question?: unknown } | null | undefined)?.question;
    return typeof id === "string" ? [id] : [];
  });
