import { isText, numberOptions, type PuzzleKind } from "@/games/climb/kind";
import { SHAPES, type Shape } from "@/games/mission/rules";
import { pick, randomInt, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** One side of a scale: shapes of unknown weight, and loose weights in kilograms. */
export type Side = { shapes: Shape[]; kilos: number };
export type Scale = { left: Side; right: Side };
export type BalanceSpec = {
  title: string;
  story: string;
  /** What each shape really weighs. Students work this out. */
  weights: Array<{ shape: Shape; kilos: number }>;
  scales: Scale[];
  ask: Shape;
};

type Plan = {
  shapes: number;
  scales: number;
  heaviest: number;
  /** No scale may give one shape away alone, so scales must be combined. */
  combined: boolean;
  /** At least one scale has shapes on both sides. */
  bothSides: boolean;
};

export const balancePlan = (level: number): Plan =>
  [
    { shapes: 1, scales: 1, heaviest: 9, combined: false, bothSides: false },
    { shapes: 1, scales: 1, heaviest: 12, combined: false, bothSides: true },
    { shapes: 2, scales: 2, heaviest: 9, combined: false, bothSides: false },
    { shapes: 2, scales: 2, heaviest: 12, combined: false, bothSides: true },
    { shapes: 3, scales: 3, heaviest: 12, combined: false, bothSides: false },
    { shapes: 3, scales: 3, heaviest: 15, combined: false, bothSides: true },
    { shapes: 2, scales: 2, heaviest: 12, combined: true, bothSides: false },
    { shapes: 2, scales: 2, heaviest: 15, combined: true, bothSides: true },
    { shapes: 3, scales: 3, heaviest: 12, combined: true, bothSides: false },
    { shapes: 3, scales: 3, heaviest: 18, combined: true, bothSides: true },
  ][clampLevel(level) - 1];

const weigh = ({ shapes, kilos }: Side, weights: BalanceSpec["weights"]) =>
  shapes.reduce((sum, shape) => sum + (weights.find((entry) => entry.shape === shape)?.kilos ?? Number.NaN), kilos);

/** Left shapes minus right shapes, one number for each kind. */
const rowOf = ({ left, right }: Scale, kinds: Shape[]) =>
  kinds.map((kind) => left.shapes.filter((shape) => shape === kind).length - right.shapes.filter((shape) => shape === kind).length);

/** True when the scales alone settle what one shape weighs. */
export function isSettled(scales: Scale[], kinds: Shape[], ask: Shape): boolean {
  const rank = (rows: number[][]) => {
    const matrix = rows.map((row) => [...row]);
    let found = 0;
    for (let col = 0; col < kinds.length; col += 1) {
      const at = matrix.findIndex((row, index) => index >= found && Math.abs(row[col]) > 1e-9);
      if (at < 0) continue;
      [matrix[found], matrix[at]] = [matrix[at], matrix[found]];
      for (let other = 0; other < matrix.length; other += 1) {
        if (other === found) continue;
        const share = matrix[other][col] / matrix[found][col];
        matrix[other] = matrix[other].map((value, index) => value - share * matrix[found][index]);
      }
      found += 1;
    }
    return found;
  };
  const rows = scales.map((scale) => rowOf(scale, kinds));
  return rank(rows) === rank([...rows, kinds.map((kind) => (kind === ask ? 1 : 0))]);
}

const sideText = ({ shapes, kilos }: Side) => [...shapes, ...(kilos > 0 ? [`${kilos} kg`] : [])].join(" + ");
export const scaleText = ({ left, right }: Scale) => `${sideText(left)} = ${sideText(right)}`;

export const balanceAnswer = ({ weights, ask }: BalanceSpec) => weights.find((entry) => entry.shape === ask)!.kilos;

export const balanceOptions = (spec: BalanceSpec) => {
  const answer = balanceAnswer(spec);
  const others = spec.weights.filter((entry) => entry.shape !== spec.ask).map((entry) => entry.kilos);
  return numberOptions(answer, [others[0] ?? answer * 2, answer + 1, answer - 2]);
};

const STORIES = [
  ["The Parcel Office", "The labels fell off. Use the scales to find what one parcel weighs."],
  ["Moon Rocks", "Astronauts brought back odd rocks. Each shape always weighs the same."],
  ["The Fruit Robot", "A robot packs shapes by weight, but its screen is broken."],
  ["The Treasure Scale", "Every scale here is level. That is your only clue."],
  ["The Weight Room", "Someone painted over the numbers on the weights."],
] as const;

const splitSide = (rng: Rng, kinds: Shape[], most: number): Shape[] => Array.from({ length: randomInt(rng, 1, most) }, () => pick(rng, kinds)).sort();

export const balanceKind: PuzzleKind<BalanceSpec> = {
  id: "balance-lab",
  rounds: 6,
  ladder: [
    "One shape on one scale",
    "The same shape on both sides",
    "Two shapes, two scales",
    "Shapes on both sides",
    "Three shapes in a chain",
    "Three shapes, with some on both sides",
    "No scale gives a shape away, so combine two",
    "Combine two scales with shapes on both sides",
    "Combine three scales",
    "Combine three scales, with shapes on both sides",
  ],
  builtIn: (level, { rng }) => {
    const plan = balancePlan(level);
    return retry(() => {
      const [title, story] = pick(rng, STORIES);
      const kinds = shuffle(rng, SHAPES).slice(0, plan.shapes);
      const weights = kinds.map((shape) => ({ shape, kilos: randomInt(rng, 2, plan.heaviest) }));
      const scales = Array.from({ length: plan.scales }, (_, index): Scale => {
        // A chain adds one new shape on each scale. Combined scales mix them all.
        const known = plan.combined ? kinds : kinds.slice(0, index + 1);
        const left = splitSide(rng, known, 3);
        const right = plan.bothSides && (index === plan.scales - 1 || rng() < 0.4) ? splitSide(rng, known, 2) : [];
        const tilt = weigh({ shapes: left, kilos: 0 }, weights) - weigh({ shapes: right, kilos: 0 }, weights);
        return { left: { shapes: left, kilos: Math.max(0, -tilt) }, right: { shapes: right, kilos: Math.max(0, tilt) } };
      });
      const spec = { title, story, weights, scales, ask: plan.combined ? pick(rng, kinds) : kinds[plan.shapes - 1] };
      return balanceKind.fits(spec, level) ? spec : null;
    });
  },
  fits: (spec, level) => {
    const plan = balancePlan(level);
    const kinds = spec.weights.map((entry) => entry.shape);
    const used = (scale: Scale) => new Set([...scale.left.shapes, ...scale.right.shapes]);
    return (
      isText(spec.title, 60) &&
      isText(spec.story, 200) &&
      kinds.length === plan.shapes &&
      new Set(kinds).size === kinds.length &&
      spec.weights.every(({ kilos }) => Number.isInteger(kilos) && kilos >= 1 && kilos <= plan.heaviest) &&
      spec.scales.length === plan.scales &&
      new Set(spec.scales.map(scaleText)).size === spec.scales.length &&
      kinds.includes(spec.ask) &&
      spec.scales.every(
        ({ left, right }) =>
          left.shapes.length >= 1 &&
          left.shapes.length <= 4 &&
          right.shapes.length <= 3 &&
          [...left.shapes, ...right.shapes].every((shape) => kinds.includes(shape)) &&
          [left.kilos, right.kilos].every((kilos) => Number.isInteger(kilos) && kilos >= 0) &&
          right.shapes.length + right.kilos > 0 &&
          weigh(left, spec.weights) === weigh(right, spec.weights) &&
          // Not a lone shape against its own weight.
          left.shapes.length + right.shapes.length + (left.kilos > 0 ? 1 : 0) >= 2 &&
          rowOf({ left, right }, kinds).some((count) => count !== 0)
      ) &&
      (!plan.bothSides || spec.scales.some((scale) => scale.right.shapes.length > 0)) &&
      isSettled(spec.scales, kinds, spec.ask) &&
      // No scale is there for nothing, and from level 7 none of them settles a shape alone.
      (plan.shapes === 1 || spec.scales.every((_, index) => !isSettled(spec.scales.filter((__, at) => at !== index), kinds, spec.ask))) &&
      (!plan.combined || spec.scales.every((scale) => used(scale).size >= 2 && kinds.every((kind) => !isSettled([scale], kinds, kind))))
    );
  },
  key: (spec) => `${spec.ask} ${spec.scales.map(scaleText).join("; ")}`,
};
