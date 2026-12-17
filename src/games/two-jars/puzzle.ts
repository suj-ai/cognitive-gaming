import type { Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type JarRun = {
  /** Share of each jar's main colour, such as 0.8. */
  share: number;
  /** Marbles that can be drawn across the whole game. */
  budget: number;
  /** `marbles` holds the draws in order. True is a blue marble. */
  rounds: Array<{ mostlyBlue: boolean; marbles: boolean[] }>;
};

/** How sure a careful player would be when they stop. */
export const JAR_TARGET = 0.89;

export function buildJarRun(level: number, rng: Rng = Math.random): JarRun {
  const safe = clampLevel(level);
  const share = safe <= 3 ? 0.8 : safe <= 6 ? 0.75 : 0.7;
  const budget = [24, 22, 20, 24, 22, 20, 44, 41, 38, 35][safe - 1];
  return {
    share,
    budget,
    rounds: Array.from({ length: 6 }, () => {
      const mostlyBlue = rng() < 0.5;
      return {
        mostlyBlue,
        marbles: Array.from({ length: budget }, () => rng() < share === mostlyBlue),
      };
    }),
  };
}

/** Probability that the jar is the mostly blue one, given the marbles seen. */
export function blueJarChance(blue: number, orange: number, share: number): number {
  const odds = (share / (1 - share)) ** (blue - orange);
  return odds / (1 + odds);
}
