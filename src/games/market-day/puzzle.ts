import { allDifferent, isText, type PuzzleKind } from "@/games/climb/kind";
import { pick, randomInt, retry, shuffle } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** Fill a basket that costs exactly the money you have. */
export type MarketSpec = {
  title: string;
  story: string;
  items: Array<{ name: string; price: number }>;
  /** Names of one set of things that adds up. Our code adds up the prices. */
  basket: string[];
};

export const marketPlan = (level: number) => {
  const safe = clampLevel(level);
  return {
    items: [4, 5, 5, 6, 6, 6, 7, 7, 8, 8][safe - 1],
    basket: [2, 2, 2, 3, 3, 3, 3, 4, 4, 5][safe - 1],
    most: [5, 9, 15, 12, 20, 30, 40, 50, 75, 99][safe - 1],
    least: [1, 1, 3, 2, 3, 5, 8, 10, 12, 15][safe - 1],
  };
};

export const budgetOf = ({ items, basket }: MarketSpec) => basket.reduce((sum, name) => sum + (items.find((item) => item.name === name)?.price ?? Number.NaN), 0);

/** Every set of things that costs exactly the budget. */
export function exactBaskets(spec: MarketSpec): string[][] {
  const budget = budgetOf(spec);
  return Array.from({ length: 1 << spec.items.length }, (_, mask) => spec.items.filter((__, index) => mask & (1 << index)))
    .filter((chosen) => chosen.length > 0 && chosen.reduce((sum, item) => sum + item.price, 0) === budget)
    .map((chosen) => chosen.map((item) => item.name));
}

const STALLS = [
  { title: "The Fruit Stall", story: "Spend every coin on fruit for the picnic.", goods: ["Mango", "Banana", "Guava", "Orange", "Papaya", "Melon", "Pear", "Grapes", "Lemon", "Coconut"] },
  { title: "The Stationery Shop", story: "The school shop closes soon. Use all your coins.", goods: ["Pencil", "Eraser", "Ruler", "Notebook", "Crayons", "Glue", "Sharpener", "Stickers", "Paintbrush", "Folder"] },
  { title: "The Toy Stall", story: "You saved these coins all month. Spend them all.", goods: ["Yo-yo", "Kite", "Marbles", "Puzzle", "Toy Car", "Ball", "Puppet", "Whistle", "Skipping Rope", "Blocks"] },
  { title: "The Garden Stall", story: "Buy things for the school garden. No change, please.", goods: ["Tulip", "Fern", "Flower Pot", "Soil", "Seeds", "Trowel", "Rose", "Watering Can", "Basil", "Gloves"] },
  { title: "The Bakery", story: "The baker has no change today, so pay the exact amount.", goods: ["Bun", "Muffin", "Biscuit", "Loaf", "Pretzel", "Scone", "Tart", "Roll", "Cupcake", "Pie"] },
];

export const marketKind: PuzzleKind<MarketSpec> = {
  id: "market-day",
  rounds: 6,
  ladder: [
    "Two things, up to 5 coins each",
    "Two things from five",
    "Bigger prices",
    "Three things from six",
    "Three things, up to 20 coins",
    "Three things, up to 30 coins",
    "Seven things on the stall",
    "Four things in the basket",
    "Four things, up to 75 coins",
    "Five things, up to 99 coins",
  ],
  builtIn: (level, { rng }) => {
    const plan = marketPlan(level);
    return retry(() => {
      const { title, story, goods } = pick(rng, STALLS);
      const items = shuffle(rng, goods).slice(0, plan.items).map((name) => ({ name, price: randomInt(rng, plan.least, plan.most) }));
      const spec = { title, story, items, basket: shuffle(rng, items).slice(0, plan.basket).map((item) => item.name) };
      return marketKind.fits(spec, level) ? spec : null;
    });
  },
  fits: (spec, level) => {
    const plan = marketPlan(level);
    const names = spec.items.map((item) => item.name);
    return (
      isText(spec.title, 60) &&
      isText(spec.story, 200) &&
      names.length === plan.items &&
      allDifferent(names) &&
      names.every((name) => isText(name, 24)) &&
      spec.items.every(({ price }) => Number.isInteger(price) && price >= plan.least && price <= plan.most) &&
      spec.basket.length === plan.basket &&
      allDifferent(spec.basket) &&
      spec.basket.every((name) => names.includes(name)) &&
      // No shortcut with fewer things, and not so many ways that any guess works.
      exactBaskets(spec).every((basket) => basket.length >= plan.basket) &&
      exactBaskets(spec).length <= 3
    );
  },
  key: (spec) => `${spec.title} ${budgetOf(spec)} ${spec.items.map((item) => item.price).join("-")}`,
};
