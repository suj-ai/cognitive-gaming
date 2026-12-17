import type { Rng } from "@/games/random";
import type { Grade } from "@/lib/training/types";

/**
 * A climbing puzzle gets harder while it is played. Claude writes the puzzles ahead,
 * our code checks each one, and built-in ones fill any gap. A `spec` is the plain
 * data of one puzzle: the board draws it and works out the answer from it.
 */
export type PuzzleKind<S> = {
  /** The game's id in the catalogue. */
  id: string;
  rounds: number;
  /** What each level asks for, from level 1 to level 10. Students see it. */
  ladder: readonly string[];
  /** A puzzle without AI. `seen` lists what this student had, newest first. */
  builtIn: (level: number, options: { rng: Rng; seen: readonly string[]; grade: Grade }) => S;
  /** Whether a puzzle can be solved, has one answer and belongs at this level. Keep it strict. */
  fits: (spec: S, level: number) => boolean;
  /** What makes a puzzle the same as another. Question banks return the question's id. */
  key: (spec: S) => string;
};

/** Text that is there, and short enough for the screen. */
export const isText = (text: string, max: number, min = 1) => text.trim().length >= min && text.trim().length <= max;

export const sameWord = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export const allDifferent = (words: readonly string[]) => new Set(words.map((word) => word.trim().toLowerCase())).size === words.length;

/** Four or so number options around the answer. `tempting` are the likely mistakes. */
export function numberOptions(answer: number, tempting: readonly number[], count = 4): string[] {
  const options = new Set([answer]);
  for (const value of [...tempting, answer + 1, answer - 1, answer + 2, answer + 3, answer + 4]) {
    if (options.size < count && Number.isInteger(value) && value > 0) options.add(value);
  }
  return [...options].sort((a, b) => a - b).map(String);
}
