import { allDifferent, isText, type PuzzleKind } from "@/games/climb/kind";
import { SORTS, STATEMENTS } from "@/games/claim-sorter/bank";
import { pickFresh } from "@/games/questions";
import { shuffle } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** Sentences to sort by what they do in an argument. */
export type SorterSpec = {
  id?: string;
  title: string;
  /** What the sentences are about. From level 7, the claim they are judged against. */
  about: string;
  items: Array<{ text: string; bin: string; why: string }>;
};

export const BINS = {
  fact: ["Fact", "Opinion"],
  part: ["Claim", "Evidence", "Reasoning"],
  strength: ["Strong Evidence", "Weak Evidence", "Not About the Claim"],
} as const;

export const sorterPlan = (level: number): { bins: readonly string[]; items: number; tier: keyof typeof BINS } => {
  const safe = clampLevel(level);
  const tier = safe <= 3 ? "fact" : safe <= 6 ? "part" : "strength";
  return { tier, bins: BINS[tier], items: [4, 5, 6, 3, 4, 5, 3, 4, 5, 6][safe - 1] };
};

export const sorterKind: PuzzleKind<SorterSpec> = {
  id: "claim-sorter",
  rounds: 6,
  ladder: [
    "Fact or opinion? Four sentences",
    "Fact or opinion? Five sentences",
    "Fact or opinion? Six sentences",
    "Claim, evidence or reasoning?",
    "Four parts of an argument",
    "Five parts of an argument",
    "Strong evidence, weak evidence or off the point?",
    "Judge four pieces of evidence",
    "Judge five pieces of evidence",
    "Judge six pieces of evidence",
  ],
  builtIn: (level, { rng, seen }) => {
    const { tier, items } = sorterPlan(level);
    if (tier === "fact") {
      const facts = shuffle(rng, STATEMENTS.filter((item) => item.bin === "Fact"));
      const opinions = shuffle(rng, STATEMENTS.filter((item) => item.bin === "Opinion"));
      const split = Math.floor(items / 2) + (rng() < 0.5 && items > 4 ? 1 : 0);
      const chosen = shuffle(rng, [...facts.slice(0, split), ...opinions.slice(0, items - split)]);
      return { title: "Fact or Opinion", about: "A fact can be checked. An opinion is what someone thinks or feels.", items: chosen };
    }
    const set = pickFresh(SORTS[tier], seen, 1, rng)[0];
    // One from each bin first, so no bin is ever empty.
    const mixed = shuffle(rng, set.items);
    const base = BINS[tier].map((bin) => mixed.find((item) => item.bin === bin)!);
    return { ...set, items: shuffle(rng, [...base, ...mixed.filter((item) => !base.includes(item))].slice(0, items)) };
  },
  fits: ({ title, about, items }, level) => {
    const plan = sorterPlan(level);
    return (
      isText(title, 60) &&
      isText(about, 200) &&
      items.length === plan.items &&
      allDifferent(items.map((item) => item.text)) &&
      items.every((item) => isText(item.text, 200, 8) && isText(item.why, 240, 5) && plan.bins.includes(item.bin)) &&
      plan.bins.every((bin) => items.some((item) => item.bin === bin))
    );
  },
  key: ({ id, title, items }) => id ?? `${title}: ${items[0].text}`,
};
