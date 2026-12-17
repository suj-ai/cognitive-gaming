import { BRIDGES, type Bridge } from "@/games/bridge-word/bank";
import { isText, type PuzzleKind } from "@/games/climb/kind";
import { bandBanks, isQuestion, pickOne } from "@/games/climb/quiz";

const plain = (word: string) => word.toLowerCase().replace(/[^a-z]/g, "");

export const BRIDGE_PROMPT = "Which one word joins onto the end of all three?";
export const explainBridge = ({ answer, joined }: Bridge) => `The word is ${answer}: ${joined}.`;

export const bridgeKind: PuzzleKind<Bridge> = {
  id: "bridge-word",
  rounds: 6,
  ladder: [
    "Everyday words",
    "Everyday words, with closer choices",
    "Words that join in less common ways",
    "Choices that fit two of the three",
    "Words with more than one meaning",
    "Less common joined words",
    "Every wrong choice fits at least one",
    "Words from science and work",
    "Rare joined words",
    "Rare words, and very close choices",
  ],
  builtIn: (level, { rng, seen }) => pickOne(bandBanks(BRIDGES, level), seen, rng),
  fits: (spec) => {
    const joined = spec.joined.split(",").map(plain);
    return (
      spec.clues.length === 3 &&
      new Set(spec.clues.map(plain)).size === 3 &&
      spec.clues.every((clue) => isText(clue, 16)) &&
      // Each clue and the answer have to make the joined word, letter by letter.
      spec.clues.every((clue, index) => joined[index] === plain(clue) + plain(spec.answer)) &&
      isQuestion({ ...spec, prompt: BRIDGE_PROMPT, explanation: explainBridge(spec) }, { prompt: 160, option: 20 })
    );
  },
  key: (spec) => spec.id || spec.answer,
};
