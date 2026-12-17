import type { PuzzleKind } from "@/games/climb/kind";
import { bandBanks, isQuestion, pickOne } from "@/games/climb/quiz";
import type { Question } from "@/games/questions";
import { FACTS } from "@/games/sure-or-not/bank";

export const sureKind: PuzzleKind<Question> = {
  id: "sure-or-not",
  rounds: 6,
  ladder: [
    "Facts most people have heard",
    "Facts from school",
    "Facts that trick some people",
    "Facts with a common wrong answer",
    "Things many people are sure of, and get wrong",
    "Less familiar facts",
    "Numbers and dates that surprise",
    "Facts from several subjects",
    "Hard facts with close choices",
    "Facts few people know",
  ],
  builtIn: (level, { rng, seen }) => pickOne(bandBanks(FACTS, level), seen, rng),
  fits: (spec) => isQuestion(spec, { prompt: 220, option: 80 }),
  key: (spec) => spec.id || spec.prompt,
};
