import { shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type ErrandCategory = "animal" | "food" | "instrument" | "vehicle" | "writing";
type ErrandWord = { word: string; big: boolean; category: ErrandCategory | null };

export const ERRAND_WORDS: ErrandWord[] = [
  ...["elephant", "whale", "crocodile", "giraffe"].map((word) => ({
    word,
    big: true,
    category: "animal" as const,
  })),
  ...["ant", "bee", "butterfly", "sparrow"].map((word) => ({
    word,
    big: false,
    category: "animal" as const,
  })),
  ...["mango", "biscuit", "grape", "samosa", "carrot"].map((word) => ({
    word,
    big: false,
    category: "food" as const,
  })),
  ...["piano", "harp"].map((word) => ({ word, big: true, category: "instrument" as const })),
  ...["flute", "harmonica"].map((word) => ({ word, big: false, category: "instrument" as const })),
  ...["bus", "train", "ship", "tractor", "helicopter"].map((word) => ({
    word,
    big: true,
    category: "vehicle" as const,
  })),
  ...["pencil", "chalk", "crayon", "pen"].map((word) => ({
    word,
    big: false,
    category: "writing" as const,
  })),
  ...["mountain", "bridge", "castle", "stadium", "lighthouse", "windmill"].map((word) => ({
    word,
    big: true,
    category: null,
  })),
  ...["coin", "button", "spoon", "stamp", "ring", "marble"].map((word) => ({
    word,
    big: false,
    category: null,
  })),
];

export const ERRAND_CUES: Record<ErrandCategory, string> = {
  animal: "an animal",
  food: "something you can eat",
  instrument: "a musical instrument",
  vehicle: "something you ride in",
  writing: "something you write or draw with",
};

export const ERRAND_ACTIONS = ["Ring the Bell", "Raise the Flag", "Light the Lamp"] as const;

export type ErrandRun = {
  errands: ErrandCategory[];
  /** `expected` is "big", "small" or the index of an errand. */
  cards: Array<{ word: string; expected: "big" | "small" | number }>;
  timeLimitMs: number;
};

export function buildErrandRun(level: number, rng: Rng = Math.random): ErrandRun {
  const safe = clampLevel(level);
  const errandCount = safe <= 3 ? 1 : safe <= 7 ? 2 : 3;
  const total = 18;
  const errands = shuffle(rng, Object.keys(ERRAND_CUES) as ErrandCategory[]).slice(0, errandCount);
  const cuesEach = errandCount === 1 ? 4 : errandCount === 2 ? 3 : 2;
  const cues = errands.flatMap((category, index) =>
    shuffle(
      rng,
      ERRAND_WORDS.filter((entry) => entry.category === category),
    )
      .slice(0, cuesEach)
      .map(({ word }) => ({ word, expected: index })),
  );
  const others = ERRAND_WORDS.filter(
    ({ category }) => category === null || !errands.includes(category),
  );
  const half = Math.ceil((total - cues.length) / 2);
  const sized = (big: boolean, count: number) =>
    shuffle(
      rng,
      others.filter((entry) => entry.big === big),
    )
      .slice(0, count)
      .map(({ word }) => ({ word, expected: big ? ("big" as const) : ("small" as const) }));
  const sorting = shuffle(rng, [...sized(true, half), ...sized(false, total - cues.length - half)]);
  // Start with plain sorting, so the errand has to be remembered rather than rehearsed.
  const opening = sorting.slice(0, 4);
  return {
    errands,
    cards: [...opening, ...shuffle(rng, [...sorting.slice(4), ...cues])],
    timeLimitMs: 5200 - safe * 270,
  };
}
