import { isText, type PuzzleKind } from "@/games/climb/kind";
import type { Color } from "@/games/mission/rules";
import { pick, retry, shuffle } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export const MIRRORS = ["side", "down", "diagonal", "both", "turn"] as const;
/** Side to side, top to bottom, across the diagonal, both at once, or a half turn. */
export type Mirror = (typeof MIRRORS)[number];
export const FLOWERS = ["violet", "orange", "teal"] as const satisfies readonly Color[];
export type Flower = (typeof FLOWERS)[number];
export type Planted = { row: number; col: number; color: Flower };

/** Half a garden. The student plants the other half. */
export type GardenSpec = { title: string; story: string; flowers: Planted[] };

export const gardenPlan = (level: number): { size: number; mirror: Mirror; flowers: number; colors: number } =>
  (
    [
      { size: 4, mirror: "side", flowers: 3, colors: 1 },
      { size: 4, mirror: "side", flowers: 4, colors: 2 },
      { size: 6, mirror: "side", flowers: 5, colors: 2 },
      { size: 6, mirror: "down", flowers: 5, colors: 2 },
      { size: 6, mirror: "down", flowers: 7, colors: 3 },
      { size: 8, mirror: "side", flowers: 8, colors: 3 },
      { size: 5, mirror: "diagonal", flowers: 5, colors: 2 },
      { size: 6, mirror: "diagonal", flowers: 7, colors: 3 },
      { size: 6, mirror: "both", flowers: 4, colors: 3 },
      { size: 6, mirror: "turn", flowers: 7, colors: 3 },
    ] satisfies Array<{ size: number; mirror: Mirror; flowers: number; colors: number }>
  )[clampLevel(level) - 1];

type Spot = { row: number; col: number };
/** True for the part that is planted already. */
export function isGiven({ row, col }: Spot, size: number, mirror: Mirror): boolean {
  const half = size / 2;
  if (mirror === "side") return col < half;
  if (mirror === "diagonal") return col < row;
  if (mirror === "both") return row < half && col < half;
  return row < half;
}

/** Where a flower shows up again. */
export function reflections({ row, col }: Spot, size: number, mirror: Mirror): Spot[] {
  const last = size - 1;
  const across = { row, col: last - col };
  const below = { row: last - row, col };
  const turned = { row: last - row, col: last - col };
  return { side: [across], down: [below], diagonal: [{ row: col, col: row }], both: [across, below, turned], turn: [turned] }[mirror];
}

export const spotName = ({ row, col }: Spot) => `${row},${col}`;

/** The flowers to plant, by spot. */
export const missingFlowers = ({ flowers }: GardenSpec, level: number): Map<string, Flower> => {
  const { size, mirror } = gardenPlan(level);
  return new Map(flowers.flatMap((flower) => reflections(flower, size, mirror).map((spot) => [spotName(spot), flower.color] as const)));
};

export const MIRROR_TEXT: Record<Mirror, string> = {
  side: "The right half mirrors the left half, like a butterfly.",
  down: "The bottom half mirrors the top half, like a lake.",
  diagonal: "The garden folds along the diagonal line. A row on one side becomes a column on the other.",
  both: "The garden mirrors side to side and top to bottom. Plant three quarters.",
  turn: "Give the top half a half turn to get the bottom half. This is not a mirror.",
};

const STORIES = [
  ["The Butterfly Bed", "The gardener planted one part and left you the rest."],
  ["The Palace Lawn", "The queen likes both sides to match."],
  ["The Roof Garden", "From the sky, the flowers should make a picture."],
  ["The Lake Walk", "The flowers should look like a reflection in the water."],
  ["The School Courtyard", "Your class plants the other part today."],
] as const;

export const gardenKind: PuzzleKind<GardenSpec> = {
  id: "mirror-garden",
  rounds: 6,
  ladder: [
    "Mirror three flowers, side to side",
    "Two colors",
    "A bigger garden",
    "Mirror from top to bottom",
    "Seven flowers in three colors",
    "A garden of 64 squares",
    "Mirror across a diagonal line",
    "A bigger diagonal garden",
    "Mirror both ways at once",
    "A half turn, which is not a mirror",
  ],
  builtIn: (level, { rng }) => {
    const { size, mirror, flowers, colors } = gardenPlan(level);
    const spots = Array.from({ length: size * size }, (_, index) => ({ row: Math.floor(index / size), col: index % size })).filter((spot) => isGiven(spot, size, mirror));
    return retry(() => {
      const [title, story] = pick(rng, STORIES);
      const palette = shuffle(rng, FLOWERS).slice(0, colors);
      const spec = { title, story, flowers: shuffle(rng, spots).slice(0, flowers).map((spot) => ({ ...spot, color: pick(rng, palette) })) };
      return gardenKind.fits(spec, level) ? spec : null;
    });
  },
  fits: ({ title, story, flowers }, level) => {
    const plan = gardenPlan(level);
    return (
      isText(title, 60) &&
      isText(story, 200) &&
      flowers.length === plan.flowers &&
      new Set(flowers.map(spotName)).size === flowers.length &&
      new Set(flowers.map((flower) => flower.color)).size === plan.colors &&
      flowers.every(
        (flower) =>
          Number.isInteger(flower.row) &&
          Number.isInteger(flower.col) &&
          flower.row >= 0 &&
          flower.col >= 0 &&
          flower.row < plan.size &&
          flower.col < plan.size &&
          isGiven(flower, plan.size, plan.mirror),
      )
    );
  },
  key: ({ flowers }) => flowers.map(({ row, col, color }) => `${row}${col}${color[0]}`).sort().join(" "),
};
