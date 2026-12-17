import { retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** Share of event pairs in the right order. Random ordering averages one half. */
export function scoreOrder(order: number[]): number {
  let right = 0;
  let total = 0;
  for (let i = 0; i < order.length; i += 1) {
    for (let j = i + 1; j < order.length; j += 1) {
      total += 1;
      if (order[i] < order[j]) right += 1;
    }
  }
  return total === 0 ? 1 : right / total;
}

/** Earlier steps of a story still make sense alone, so short levels use a prefix. */
export const storyLength = (level: number) => {
  const safe = clampLevel(level);
  return safe <= 3 ? 4 : safe <= 7 ? 5 : 6;
};

/** A shuffled order that is never already solved. */
export function scrambleOrder(length: number, rng: Rng = Math.random): number[] {
  const order = Array.from({ length }, (_, index) => index);
  return retry(() => {
    const mixed = shuffle(rng, order);
    return scoreOrder(mixed) < 0.7 ? mixed : null;
  });
}
