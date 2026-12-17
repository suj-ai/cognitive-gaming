import { isText, type PuzzleKind } from "@/games/climb/kind";
import { bandBanks, isQuestion, pickOne } from "@/games/climb/quiz";
import { DEDUCTIONS } from "@/games/deduction/bank";
import { buildOrderingQuestion, type ClueQuestion } from "@/games/deduction/puzzle";

export const deductionKind: PuzzleKind<ClueQuestion> = {
  id: "deduction",
  rounds: 6,
  ladder: [
    "Two clues in a row",
    "Three people to put in order",
    "Four people, and a clue that rules out",
    "Must be true, or only could be",
    "Clues that only work together",
    "Five people to put in order",
    "If this, then that",
    "Groups that overlap",
    "Long chains of reasoning",
    "Many clues, and nothing to spare",
  ],
  builtIn: (level, { rng, seen }) => (rng() < 0.45 ? buildOrderingQuestion(level) : pickOne(bandBanks(DEDUCTIONS, level), seen, rng)),
  fits: (spec) => (spec.clues ?? []).length <= 7 && (spec.clues ?? []).every((clue) => isText(clue, 160, 5)) && isQuestion(spec, { prompt: 400, option: 100 }),
  // Every generated race has the same id, so its clues tell it apart.
  key: (spec) => (spec.id && spec.id !== "ordering" ? spec.id : [...(spec.clues ?? []), spec.prompt].join(" ")),
};
