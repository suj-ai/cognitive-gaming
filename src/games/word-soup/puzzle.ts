import { isText, type PuzzleKind } from "@/games/climb/kind";
import { pick, shuffle, type Rng } from "@/games/random";
import { WORDS } from "@/games/word-soup/bank";
import { clampLevel } from "@/lib/training/progression";

/** Letters in a bowl. The clue says which word to make. */
export type SoupSpec = { title: string; clue: string; word: string };

export const soupPlan = (level: number) => {
  const safe = clampLevel(level);
  return { letters: [3, 3, 4, 4, 5, 5, 6, 6, 7, 8][safe - 1], extra: [0, 2, 0, 2, 1, 2, 1, 3, 2, 3][safe - 1] };
};

/** The word's letters and a few that do not belong, never already in order. */
export function soupLetters({ word }: SoupSpec, level: number, rng: Rng = Math.random): string[] {
  const extra = Array.from({ length: soupPlan(level).extra }, () => pick(rng, [..."abcdefghiklmnoprstuw"]));
  for (;;) {
    const letters = shuffle(rng, [...word, ...extra]);
    if (letters.slice(0, word.length).join("") !== word) return letters;
  }
}

export const soupKind: PuzzleKind<SoupSpec> = {
  id: "word-soup",
  rounds: 8,
  ladder: [
    "Three letters",
    "Three letters, and two that do not belong",
    "Four letters",
    "Four letters, and two that do not belong",
    "Five letters, one extra",
    "Five letters, two extra",
    "Six letters, one extra",
    "Six letters, three extra",
    "Seven letters, two extra",
    "Eight letters, three extra",
  ],
  builtIn: (level, { rng, seen }) => {
    const pool = WORDS.filter(({ word }) => word.length === soupPlan(level).letters);
    const fresh = pool.filter(({ word }) => !seen.includes(word));
    return { title: "Word Soup", ...pick(rng, fresh.length > 0 ? fresh : pool) };
  },
  fits: ({ title, clue, word }, level) =>
    isText(title, 60) &&
    isText(clue, 110, 8) &&
    /^[a-z]+$/.test(word) &&
    new Set(word).size > 1 &&
    word.length === soupPlan(level).letters &&
    // The clue must not give the word away.
    !clue.toLowerCase().includes(word),
  key: ({ word }) => word,
};
