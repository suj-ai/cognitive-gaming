import { isText, type PuzzleKind } from "@/games/climb/kind";
import { isQuestion, nearestFirst, pickOne } from "@/games/climb/quiz";
import { FLAWS } from "@/games/flaw-finder/bank";
import type { Question } from "@/games/questions";
import { clampLevel } from "@/lib/training/progression";

/** An argument that sounds fine and is not. `prompt` is the question, and `argument` is what to read. */
export type FlawSpec = Question & { title: string; argument: string };

/** Three tiers of built-in arguments. Claude writes for the exact level. */
export const tierOf = (level: number) => (clampLevel(level) <= 3 ? 0 : clampLevel(level) <= 6 ? 1 : 2);

export const flawKind: PuzzleKind<FlawSpec> = {
  id: "flaw-finder",
  rounds: 6,
  ladder: [
    "Short arguments with one big flaw",
    "Flaws that hide behind confidence",
    "Arguments that jump too fast",
    "Flaws that sound like common sense",
    "Several true facts, and one bad step",
    "Twisted words and shaky support",
    "Surveys and samples",
    "Numbers that mislead",
    "Two things that move together",
    "Subtle statistics in a convincing text",
  ],
  builtIn: (level, { rng, seen }) => pickOne(nearestFirst(FLAWS, tierOf(level)), seen, rng),
  fits: (spec) => isText(spec.title, 60) && isText(spec.argument, 600, 30) && isQuestion(spec, { prompt: 160, option: 160 }),
  key: (spec) => spec.id || spec.title,
};
