/** Games take their randomness as an argument, so tests can check every puzzle. */
export type Rng = () => number;

export const randomInt = (rng: Rng, min: number, max: number) => min + Math.floor(rng() * (max - min + 1));

export const pick = <T>(rng: Rng, items: readonly T[]): T => items[Math.floor(rng() * items.length)];

export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** Repeats a random attempt until it works. The limit only guards against bugs. */
export function retry<T>(attempt: () => T | null): T {
  for (let i = 0; i < 5000; i += 1) {
    const result = attempt();
    if (result !== null) return result;
  }
  throw new Error("Could not build a puzzle.");
}
