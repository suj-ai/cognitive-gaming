import { isText, type PuzzleKind } from "@/games/climb/kind";
import { bandBanks, isQuestion, pickOne } from "@/games/climb/quiz";
import { PASSAGES, type Passage } from "@/games/inference/bank";

export const inferenceKind: PuzzleKind<Passage> = {
  id: "inference",
  rounds: 5,
  ladder: [
    "Two sentences, one clear conclusion",
    "Use two facts together",
    "Say what the passage supports, and no more",
    "Tempting answers that go too far",
    "Cause, or only a link?",
    "Longer passages with a twist",
    "What the writer leaves unsaid",
    "Studies and their limits",
    "Arguments with two sides",
    "Dense passages, and answers that differ by a word",
  ],
  builtIn: (level, { rng, seen }) => pickOne(bandBanks(PASSAGES, level), seen, rng),
  fits: (spec) => isText(spec.passage, 800, 40) && isQuestion(spec, { prompt: 200, option: 200 }),
  key: (spec) => spec.id || spec.passage,
};
