import { isText, type PuzzleKind } from "@/games/climb/kind";
import { COLORS, describe, PATTERNS, SHAPES, type Feature, type Item } from "@/games/mission/rules";
import { pick, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** "It is red", "it is not red" or "it is red or blue". */
export type Clue = { feature: Feature; values: string[]; is: boolean };
export type WhoSpec = { title: string; story: string; suspects: Item[]; clues: Clue[] };

export const whoPlan = (level: number) => {
  const safe = clampLevel(level);
  return {
    suspects: [4, 5, 6, 6, 8, 8, 9, 10, 12, 12][safe - 1],
    clues: [1, 2, 2, 2, 3, 3, 3, 4, 4, 5][safe - 1],
    patterned: safe >= 3,
    /** At least this many clues say what it is not. */
    nots: [0, 0, 0, 1, 1, 2, 1, 2, 3, 4][safe - 1],
    /** At least this many clues leave two choices open. */
    ors: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1][safe - 1],
  };
};

const VALUES: Record<Feature, readonly string[]> = { shape: SHAPES, color: COLORS, pattern: PATTERNS };
const matches = (item: Item, clue: Clue) => clue.values.includes(item[clue.feature]) === clue.is;
export const suspectsLeft = (suspects: Item[], clues: Clue[]) => suspects.filter((item) => clues.every((clue) => matches(item, clue)));

const everyItem = (patterned: boolean): Item[] =>
  SHAPES.flatMap((shape) => COLORS.flatMap((color) => (patterned ? PATTERNS : (["plain"] as const)).map((pattern): Item => ({ shape, color, pattern }))));

const word = (feature: Feature, value: string) => (feature === "shape" ? `a ${value}` : value);
export const clueText = ({ feature, values, is }: Clue) => `It is ${is ? "" : "not "}${values.map((value) => word(feature, value)).join(" or ")}.`;

const STORIES = [
  ["Who Took the Last Biscuit?", "Crumbs lead to this line of friends. Use the clues to find out who."],
  ["The Hidden Singer", "Someone is humming behind the curtain."],
  ["The Surprise Gift", "One of them left a gift at the door."],
  ["Lost and Found", "The lost hat belongs to one of them."],
  ["The Painted Fence", "One of them has paint on their hands."],
] as const;

function randomClue(rng: Rng, hidden: Item, patterned: boolean, kind: "is" | "not" | "or"): Clue {
  const feature = pick(rng, patterned ? (["shape", "color", "pattern"] as const) : (["shape", "color"] as const));
  const other = () => pick(rng, VALUES[feature].filter((value) => value !== hidden[feature]));
  if (kind === "is") return { feature, values: [hidden[feature]], is: true };
  if (kind === "not") return { feature, values: [other()], is: false };
  return { feature, values: rng() < 0.5 ? [hidden[feature], other()] : [other(), hidden[feature]], is: true };
}

export const whoKind: PuzzleKind<WhoSpec> = {
  id: "who-is-it",
  rounds: 8,
  ladder: [
    "Four suspects, one clue",
    "Five suspects, two clues",
    "Stripes and dots join in",
    "A clue says what it is not",
    "Eight suspects, three clues",
    "Two clues say what it is not",
    "A clue leaves two choices open",
    "Ten suspects, four clues",
    "Twelve suspects, and most clues rule out",
    "Twelve suspects, five clues, and no easy ones",
  ],
  builtIn: (level, { rng }) => {
    const plan = whoPlan(level);
    return retry(() => {
      const [title, story] = pick(rng, STORIES);
      const everyone = everyItem(plan.patterned);
      const hidden = pick(rng, everyone);
      const clues = Array.from({ length: plan.clues }, (_, index) =>
        randomClue(rng, hidden, plan.patterned, index < plan.nots ? "not" : index < plan.nots + plan.ors ? "or" : "is"),
      );
      // For each clue, someone whom only that clue rules out. This is what makes every clue count.
      const suspects = [hidden];
      for (const clue of clues) {
        const others = clues.filter((entry) => entry !== clue);
        const saved = everyone.filter((item) => !suspects.includes(item) && !matches(item, clue) && others.every((other) => matches(item, other)));
        if (saved.length === 0) return null;
        suspects.push(pick(rng, saved));
      }
      const rest = everyone.filter((item) => !suspects.includes(item) && !clues.every((clue) => matches(item, clue)));
      suspects.push(...shuffle(rng, rest).slice(0, plan.suspects - suspects.length));
      const spec = { title, story, suspects: shuffle(rng, suspects), clues };
      return whoKind.fits(spec, level) ? spec : null;
    });
  },
  fits: ({ title, story, suspects, clues }, level) => {
    const plan = whoPlan(level);
    return (
      isText(title, 60) &&
      isText(story, 200) &&
      suspects.length === plan.suspects &&
      new Set(suspects.map(describe)).size === suspects.length &&
      (plan.patterned || suspects.every((item) => item.pattern === "plain")) &&
      clues.length === plan.clues &&
      clues.every(
        ({ feature, values, is }) =>
          values.length >= 1 &&
          values.length <= (is ? 2 : 1) &&
          new Set(values).size === values.length &&
          values.every((value) => VALUES[feature].includes(value)) &&
          (plan.patterned || feature !== "pattern"),
      ) &&
      clues.filter((clue) => !clue.is).length >= plan.nots &&
      clues.filter((clue) => clue.values.length === 2).length >= plan.ors &&
      suspectsLeft(suspects, clues).length === 1 &&
      // Every clue is needed, so none can be skipped.
      clues.every((_, index) => suspectsLeft(suspects, clues.filter((__, at) => at !== index)).length > 1)
    );
  },
  key: ({ title, clues }) => `${title} ${clues.map((clue) => `${clue.is ? "" : "not "}${clue.values.join("/")}`).join(", ")}`,
};
