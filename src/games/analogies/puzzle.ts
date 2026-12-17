import { ANALOGIES, type Analogy } from "@/games/analogies/bank";
import { isText, type PuzzleKind } from "@/games/climb/kind";
import { bandBanks, isQuestion, pickOne } from "@/games/climb/quiz";

export const ANALOGY_PROMPT = "Which word completes the second pair?";
export const describeAnalogy = ({ terms: [a, b, c] }: Pick<Analogy, "terms">) => `${a} is to ${b} as ${c} is to what?`;

export const analogyKind: PuzzleKind<Analogy> = {
  id: "analogies",
  rounds: 6,
  ladder: [
    "Everyday pairs",
    "Parts, tools and what they measure",
    "Pairs from science and stories",
    "Cause and effect, and degree",
    "Links that need school knowledge",
    "Two possible links, and only one fits",
    "Abstract ideas",
    "Links across different subjects",
    "Fine differences in meaning",
    "Links that take several steps",
  ],
  builtIn: (level, { rng, seen }) => pickOne(bandBanks(ANALOGIES, level), seen, rng),
  fits: (spec) =>
    spec.terms.length === 3 &&
    spec.terms.every((term) => isText(term, 32)) &&
    !spec.terms.some((term) => term.toLowerCase() === spec.answer.toLowerCase()) &&
    isQuestion({ ...spec, prompt: ANALOGY_PROMPT }, { prompt: 160, option: 40 }),
  key: (spec) => spec.id || spec.terms.join(" "),
};
