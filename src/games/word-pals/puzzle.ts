import type { PuzzleKind } from "@/games/climb/kind";
import { isQuestion, nearestFirst, pickOne } from "@/games/climb/quiz";
import type { Question } from "@/games/questions";
import { PALS } from "@/games/word-pals/bank";
import { clampLevel } from "@/lib/training/progression";

export type PalSpec = Question & { title: string };

export const palKind: PuzzleKind<PalSpec> = {
  id: "word-pals",
  rounds: 8,
  ladder: [
    "Words that rhyme",
    "Things that belong together",
    "Opposites",
    "Words that mean the same",
    "The odd one out",
    "The word that finishes a sentence",
    "Pairs that go together",
    "A little or a lot: weak and strong words",
    "Word parts such as un and less",
    "Words with two meanings",
  ],
  builtIn: (level, { rng, seen }) => ({ title: "Word Pals", ...pickOne(nearestFirst(PALS, clampLevel(level) - 1), seen, rng) }),
  fits: (spec) => isQuestion(spec, { prompt: 160, option: 40 }),
  key: (spec) => spec.id || spec.prompt,
};
