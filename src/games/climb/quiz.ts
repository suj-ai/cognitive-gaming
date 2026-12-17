import { allDifferent, isText } from "@/games/climb/kind";
import { bandFor, pickFresh, type Band, type Question } from "@/games/questions";
import type { Rng } from "@/games/random";

/** A question has one right answer, three different wrong ones and a reason. */
export const isQuestion = ({ prompt, answer, wrong, explanation, hint }: Question, max: { prompt: number; option: number }): boolean =>
  isText(prompt, max.prompt, 5) &&
  wrong.length === 3 &&
  [answer, ...wrong].every((option) => isText(option, max.option)) &&
  allDifferent([answer, ...wrong]) &&
  isText(explanation, 400, 5) &&
  (hint === undefined || hint.length <= 200);

/**
 * Something new from the first bank that still has it. `banks` starts with the best
 * match for the level. Once all are used up, the oldest one in the first bank comes back.
 */
export function pickOne<T extends { id: string }>(banks: ReadonlyArray<readonly T[]>, seen: readonly string[], rng: Rng): T {
  const bank = banks.find((questions) => questions.some((question) => !seen.includes(question.id))) ?? banks[0];
  return pickFresh(bank, seen, 1, rng)[0];
}

/** The bank for a level, then the others from nearest to furthest. */
export const nearestFirst = <T>(banks: ReadonlyArray<readonly T[]>, at: number): Array<readonly T[]> =>
  banks.map((bank, index) => ({ bank, away: Math.abs(index - at) })).sort((a, b) => a.away - b.away).map((entry) => entry.bank);

/** The same for banks in three bands. */
export const bandBanks = <T>(banks: Record<Band, readonly T[]>, level: number): Array<readonly T[]> => {
  const bands: Band[] = ["middle", "high", "senior"];
  return nearestFirst(bands.map((band) => banks[band]), bands.indexOf(bandFor(level)));
};
