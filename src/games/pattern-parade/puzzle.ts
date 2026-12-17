import { isText, type PuzzleKind } from "@/games/climb/kind";
import { COLORS, describe, PATTERNS, SHAPES, type Color, type Item } from "@/games/mission/rules";
import { pick, randomInt, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/**
 * A row of shapes with one missing.
 * - "repeat": the unit comes again and again.
 * - "grow": the first shape is added once more each time: A B, A A B, A A A B.
 * - "double": shapes repeat on their own, and colors repeat on their own.
 */
export type PatternSpec = {
  title: string;
  story: string;
  rule: "repeat" | "grow" | "double";
  unit: Item[];
  /** Only for "double": colors that repeat, with a different length from the unit. Empty otherwise. */
  colors: Color[];
};

type Plan = { rule: PatternSpec["rule"]; unit: number; different: number; patterned: boolean; gap: "end" | "middle"; shown: number };

export const patternPlan = (level: number): Plan =>
  (
    [
      { rule: "repeat", unit: 2, different: 2, patterned: false, gap: "end", shown: 6 },
      { rule: "repeat", unit: 3, different: 2, patterned: false, gap: "end", shown: 8 },
      { rule: "repeat", unit: 3, different: 3, patterned: false, gap: "end", shown: 8 },
      { rule: "repeat", unit: 3, different: 3, patterned: false, gap: "middle", shown: 8 },
      { rule: "repeat", unit: 4, different: 3, patterned: true, gap: "end", shown: 10 },
      { rule: "repeat", unit: 4, different: 3, patterned: true, gap: "middle", shown: 10 },
      { rule: "repeat", unit: 5, different: 4, patterned: true, gap: "middle", shown: 12 },
      { rule: "grow", unit: 2, different: 2, patterned: false, gap: "end", shown: 9 },
      { rule: "grow", unit: 2, different: 2, patterned: true, gap: "middle", shown: 14 },
      { rule: "double", unit: 2, different: 2, patterned: false, gap: "middle", shown: 12 },
    ] satisfies Plan[]
  )[clampLevel(level) - 1];

const same = (a: Item, b: Item) => describe(a) === describe(b);

export function buildRow(spec: PatternSpec, level: number): { row: Item[]; gap: number; answer: Item } {
  const { shown, gap } = patternPlan(level);
  const { unit } = spec;
  let row: Item[] = [];
  if (spec.rule === "grow") {
    for (let count = 1; row.length < shown; count += 1) row.push(...Array.from({ length: count }, () => unit[0]), unit[1]);
    row = row.slice(0, shown);
  } else {
    row = Array.from({ length: shown }, (_, index) => ({
      ...unit[index % unit.length],
      ...(spec.rule === "double" ? { color: spec.colors[index % spec.colors.length] } : {}),
    }));
  }
  const at = gap === "end" ? shown - 1 : Math.floor(shown * 0.6);
  return { row, gap: at, answer: row[at] };
}

/** The answer among shapes that nearly fit. */
export function patternOptions(spec: PatternSpec, level: number, rng: Rng = Math.random): Item[] {
  const { row, answer } = buildRow(spec, level);
  const near: Item[] = [
    ...shuffle(rng, row),
    { ...answer, color: pick(rng, COLORS) },
    { ...answer, shape: pick(rng, SHAPES) },
    ...Array.from({ length: 12 }, () => ({ ...answer, color: pick(rng, COLORS), shape: pick(rng, SHAPES) })),
  ];
  const options = [answer];
  for (const item of near) if (options.length < 4 && !options.some((option) => same(option, item))) options.push(item);
  return shuffle(rng, options);
}

/** True when a list does not repeat inside itself, so it really is the shortest unit. */
const isShortest = (words: string[]) =>
  Array.from({ length: words.length - 1 }, (_, index) => index + 1).every(
    (length) => words.length % length !== 0 || words.some((word, index) => word !== words[index % length]),
  );

const STORIES = [
  ["The Balloon Parade", "Balloons float by in a pattern. One slipped away."],
  ["Beads on a String", "One bead rolled under the table."],
  ["The Flag Line", "The flags go up in order. One is still in the box."],
  ["Biscuits in a Row", "Someone ate one biscuit from the tray."],
  ["The Toy Train", "Each wagon follows the pattern. One has not arrived."],
  ["Stepping Stones", "One stone is hiding under the water."],
] as const;

export const patternKind: PuzzleKind<PatternSpec> = {
  id: "pattern-parade",
  rounds: 8,
  ladder: [
    "Two shapes take turns",
    "Three in each turn, two the same",
    "Three different shapes take turns",
    "The gap moves to the middle",
    "Four in each turn, with stripes and dots",
    "Four in each turn, gap in the middle",
    "Five in each turn",
    "One more is added every time",
    "Growing patterns with a gap inside",
    "Shapes and colors follow two patterns at once",
  ],
  builtIn: (level, { rng }) => {
    const plan = patternPlan(level);
    return retry(() => {
      const [title, story] = pick(rng, STORIES);
      const item = (): Item => ({ shape: pick(rng, SHAPES), color: pick(rng, COLORS), pattern: plan.patterned ? pick(rng, PATTERNS) : "plain" });
      const cast = Array.from({ length: plan.different }, item);
      const unit = shuffle(rng, [...cast, ...Array.from({ length: plan.unit - plan.different }, () => pick(rng, cast))]);
      const spec: PatternSpec = { title, story, rule: plan.rule, unit, colors: plan.rule === "double" ? shuffle(rng, COLORS).slice(0, 3) : [] };
      return patternKind.fits(spec, level) ? spec : null;
    });
  },
  fits: (spec, level) => {
    const plan = patternPlan(level);
    const names = spec.unit.map(describe);
    const double = plan.rule === "double";
    return (
      isText(spec.title, 60) &&
      isText(spec.story, 200) &&
      spec.rule === plan.rule &&
      spec.unit.length === plan.unit &&
      (double ? new Set(spec.unit.map((item) => item.shape)).size === 2 : new Set(names).size === plan.different) &&
      (double ? spec.colors.length === 3 && new Set(spec.colors).size === 3 : spec.colors.length === 0) &&
      (double || isShortest(names)) &&
      (plan.patterned || spec.unit.every((item) => item.pattern === "plain"))
    );
  },
  key: ({ rule, unit, colors }) => `${rule} ${unit.map((item) => `${item.color[0]}${item.shape.slice(0, 3)}${item.pattern[0]}`).join(" ")} ${colors.map((color) => color[0]).join("")}`.trim(),
};

export function explainPattern({ rule, unit, colors }: PatternSpec): string {
  if (rule === "grow") return `Each time there is one more ${describe(unit[0])} before the ${describe(unit[1])}.`;
  if (rule === "double") return `The shapes go ${unit.map((item) => item.shape).join(", ")}. The colors go ${colors.join(", ")}. Both start again on their own.`;
  return `The pattern is ${unit.map(describe).join(", ")}, then it starts again.`;
}

export const randomItems = (rng: Rng, count: number, patterned: boolean): Item[] =>
  retry(() => {
    const items = Array.from({ length: count }, (): Item => ({
      shape: SHAPES[randomInt(rng, 0, SHAPES.length - 1)],
      color: pick(rng, COLORS),
      pattern: patterned ? pick(rng, PATTERNS) : "plain",
    }));
    return new Set(items.map(describe)).size === count ? items : null;
  });
