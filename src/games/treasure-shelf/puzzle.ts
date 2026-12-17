import { isText, type PuzzleKind } from "@/games/climb/kind";
import { COLORS, describe, PATTERNS, SHAPES, type Item } from "@/games/mission/rules";
import { randomItems } from "@/games/pattern-parade/puzzle";
import { pick, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** A shelf of treasures to look at, then remember. */
export type ShelfSpec = { title: string; story: string; items: Item[] };
export type ShelfAsk = "gone" | "new" | "place";

export const shelfPlan = (level: number): { items: number; patterned: boolean; ask: ShelfAsk; seconds: number } => {
  const safe = clampLevel(level);
  return {
    items: [3, 4, 5, 5, 6, 6, 7, 6, 7, 9][safe - 1],
    patterned: safe >= 4,
    ask: safe <= 4 ? "gone" : safe <= 7 ? "new" : "place",
    seconds: [8, 9, 10, 9, 10, 9, 10, 11, 11, 12][safe - 1],
  };
};

export type ShelfQuestion = { ask: ShelfAsk; question: string; after: Item[]; options: Item[]; answer: Item; /** For "place", where it stood. */ at: number };

const isIn = (items: Item[], item: Item) => items.some((entry) => describe(entry) === describe(item));

export function askShelf({ items }: ShelfSpec, level: number, rng: Rng = Math.random): ShelfQuestion {
  const { ask, patterned } = shelfPlan(level);
  const at = Math.floor(rng() * items.length);
  if (ask === "place") return { ask, question: "Where did this one stand?", after: items, options: [items[at]], answer: items[at], at };
  const strangers = shuffle(
    rng,
    SHAPES.flatMap((shape) => COLORS.flatMap((color) => (patterned ? PATTERNS : (["plain"] as const)).map((pattern): Item => ({ shape, color, pattern })))),
  ).filter((item) => !isIn(items, item));
  if (ask === "gone") {
    return {
      ask,
      question: "One is gone. Which one?",
      after: shuffle(rng, items.filter((_, index) => index !== at)),
      options: shuffle(rng, [items[at], ...strangers.slice(0, 3)]),
      answer: items[at],
      at,
    };
  }
  // The stranger looks like something on the shelf, so a quick glance is not enough.
  const like = strangers.find((item) => item.shape === items[at].shape) ?? strangers[0];
  return { ask, question: "Which one was not on the shelf?", after: [], options: shuffle(rng, [like, ...shuffle(rng, items).slice(0, 3)]), answer: like, at };
}

const STORIES = [
  ["Grandma's Shelf", "Look at the treasures. Grandma is going to tidy up."],
  ["The Toy Shop Window", "The lights go out soon. Remember the toys."],
  ["The Pirate Chest", "Look inside before the lid closes."],
  ["The Magic Cupboard", "Every time the door shuts, something happens."],
  ["The Snack Table", "Look at the biscuits before the party starts."],
] as const;

export const shelfKind: PuzzleKind<ShelfSpec> = {
  id: "treasure-shelf",
  rounds: 8,
  ladder: [
    "Three treasures. Which one is gone?",
    "Four treasures",
    "Five treasures",
    "Five treasures, with stripes and dots",
    "Six treasures. Find the one that was never there",
    "Six treasures, and less time",
    "Seven treasures",
    "Remember where each one stood",
    "Where did seven treasures stand?",
    "Where did nine treasures stand?",
  ],
  builtIn: (level, { rng }) => {
    const [title, story] = pick(rng, STORIES);
    const { items, patterned } = shelfPlan(level);
    return { title, story, items: randomItems(rng, items, patterned) };
  },
  fits: ({ title, story, items }, level) => {
    const plan = shelfPlan(level);
    return (
      isText(title, 60) &&
      isText(story, 200) &&
      items.length === plan.items &&
      new Set(items.map(describe)).size === items.length &&
      (plan.patterned || items.every((item) => item.pattern === "plain"))
    );
  },
  key: ({ items }) => items.map((item) => `${item.color[0]}${item.shape.slice(0, 2)}${item.pattern[0]}`).join(" "),
};
