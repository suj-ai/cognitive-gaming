export const CONFIDENCE_LEVELS = [
  { label: "Just Guessing", value: 0.3 },
  { label: "Fairly Sure", value: 0.7 },
  { label: "Certain", value: 0.97 },
] as const;

/**
 * Half for knowing, half for judging it well. Being certain and wrong costs the
 * most, and always guessing cannot reach a passing score.
 */
export function scoreConfidence(correct: boolean, confidence: number): number {
  const miss = (confidence - (correct ? 1 : 0)) ** 2;
  return (correct ? 0.5 : 0) + 0.5 * (1 - miss);
}
