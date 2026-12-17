import { allDifferent, isText, type PuzzleKind } from "@/games/climb/kind";
import { pick, randomInt, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** A choice between plans when nobody knows what will happen. Not a bet: every plan is useful work. */
export type ForesightSpec = {
  title: string;
  story: string;
  /** What is gained or lost, such as "points" or "meals served". */
  unit: string;
  /** "average": the best result over many tries. "safe": the least likely to end below zero or the target. */
  ask: "average" | "safe";
  /** Only for "safe": the result a plan needs to reach. Zero otherwise. */
  target: number;
  plans: Array<{ name: string; outcomes: Array<{ label: string; chance: number; gain: number }> }>;
};

type Plan = { plans: number; outcomes: [min: number, max: number]; step: number; losses: boolean; ask: ForesightSpec["ask"] };
export const foresightPlan = (level: number): Plan =>
  (
    [
      { plans: 2, outcomes: [1, 2], step: 50, losses: false, ask: "average" },
      { plans: 2, outcomes: [2, 2], step: 25, losses: false, ask: "average" },
      { plans: 3, outcomes: [1, 2], step: 10, losses: false, ask: "average" },
      { plans: 3, outcomes: [2, 2], step: 10, losses: true, ask: "average" },
      { plans: 3, outcomes: [2, 3], step: 10, losses: false, ask: "safe" },
      { plans: 3, outcomes: [2, 3], step: 10, losses: true, ask: "average" },
      { plans: 3, outcomes: [3, 3], step: 10, losses: true, ask: "safe" },
      { plans: 4, outcomes: [2, 3], step: 10, losses: true, ask: "average" },
      { plans: 4, outcomes: [3, 3], step: 5, losses: true, ask: "safe" },
      { plans: 4, outcomes: [3, 4], step: 5, losses: true, ask: "average" },
    ] satisfies Plan[]
  )[clampLevel(level) - 1];

type Choice = ForesightSpec["plans"][number];
export const averageOf = ({ outcomes }: Choice) => Math.round(outcomes.reduce((sum, outcome) => sum + outcome.chance * outcome.gain, 0)) / 100;
export const chanceOfTarget = ({ outcomes }: Choice, target: number) => outcomes.filter((outcome) => outcome.gain >= target).reduce((sum, outcome) => sum + outcome.chance, 0);

const worth = (spec: ForesightSpec, plan: Choice) => (spec.ask === "average" ? averageOf(plan) : chanceOfTarget(plan, spec.target));
export const bestPlan = (spec: ForesightSpec): Choice => [...spec.plans].sort((a, b) => worth(spec, b) - worth(spec, a))[0];

/** True when the biggest number on the page belongs to the wrong plan. */
export const isTricky = (spec: ForesightSpec) => {
  const most = (plan: Choice) => Math.max(...plan.outcomes.map((outcome) => outcome.gain));
  return Math.max(...spec.plans.map(most)) > most(bestPlan(spec));
};

export const foresightQuestion = ({ ask, target, unit }: ForesightSpec) =>
  ask === "average" ? `Over many tries, which plan gives the most ${unit} on average?` : `Which plan is most likely to reach at least ${target} ${unit}?`;

export function explainForesight(spec: ForesightSpec): string {
  return spec.plans
    .map((plan) =>
      spec.ask === "average"
        ? `${plan.name}: ${plan.outcomes.map(({ chance, gain }) => `${chance}% of ${gain}`).join(" + ")} = ${averageOf(plan)}.`
        : `${plan.name}: ${chanceOfTarget(plan, spec.target)}% reach ${spec.target}.`,
    )
    .join(" ");
}

const SCENES = [
  { title: "The School Fair", story: "Your class runs one stall. The weather decides how many people come.", unit: "points", plans: ["Lemonade Stand", "Indoor Quiz", "Puppet Show", "Art Corner"], labels: ["Sunny", "Cloudy", "Light rain", "Storm"] },
  { title: "The Rescue Drone", story: "The drone can search one area before its battery runs out.", unit: "metres searched", plans: ["River Bank", "Pine Forest", "Old Quarry", "Open Field"], labels: ["Clear air", "Some wind", "Strong wind", "Fog"] },
  { title: "The Seed Bank", story: "Plant one kind of seed this season. Nobody knows how much it will rain.", unit: "seedlings", plans: ["Millet", "Beans", "Maize", "Sunflowers"], labels: ["Good rain", "Some rain", "Little rain", "Drought"] },
  { title: "The Delivery Route", story: "One van, one route, and traffic that changes every day.", unit: "parcels", plans: ["Harbour Road", "Hill Pass", "City Centre", "Ring Road"], labels: ["Empty roads", "Light traffic", "Heavy traffic", "Road closed"] },
  { title: "The Film Club", story: "Choose one film night. Interest is hard to predict.", unit: "new members", plans: ["Space Epic", "Silent Comedy", "Nature Film", "Mystery Night"], labels: ["Full hall", "Half full", "Quiet night", "Power cut"] },
];

function chances(rng: Rng, count: number, step: number): number[] {
  if (count === 1) return [100];
  const cuts = shuffle(rng, Array.from({ length: 100 / step - 1 }, (_, index) => (index + 1) * step)).slice(0, count - 1).sort((a, b) => a - b);
  return [...cuts, 100].map((cut, index) => cut - (cuts[index - 1] ?? 0));
}

export const foresightKind: PuzzleKind<ForesightSpec> = {
  id: "plan-ahead",
  rounds: 6,
  ladder: [
    "A sure thing or a half chance",
    "Two plans, in quarters",
    "Three plans",
    "Some results lose points",
    "Reach a target, not the best average",
    "Three results for each plan, some below zero",
    "Reach a target with three results each",
    "Four plans",
    "Four plans, and chances in fives",
    "Four plans with up to four results",
  ],
  builtIn: (level, { rng }) => {
    const plan = foresightPlan(level);
    // Often, but not always, or students would learn to skip the biggest number.
    const tricky = level >= 3 && rng() < 0.65;
    return retry(() => {
      const scene = pick(rng, SCENES);
      const plans = shuffle(rng, scene.plans).slice(0, plan.plans).map((name, index) => {
        const count = level === 1 ? index + 1 : randomInt(rng, plan.outcomes[0], plan.outcomes[1]);
        const gains = Array.from({ length: count }, () => randomInt(rng, plan.losses ? -4 : 0, 12) * 10).sort((a, b) => b - a);
        return { name, outcomes: chances(rng, count, plan.step).map((chance, at) => ({ label: count === 1 ? "Whatever happens" : scene.labels[at], chance, gain: gains[at] })) };
      });
      const spec: ForesightSpec = { title: scene.title, story: scene.story, unit: scene.unit, ask: plan.ask, target: plan.ask === "safe" ? randomInt(rng, 2, 6) * 10 : 0, plans: shuffle(rng, plans) };
      return foresightKind.fits(spec, level) && (!tricky || isTricky(spec)) ? spec : null;
    });
  },
  fits: (spec, level) => {
    const plan = foresightPlan(level);
    const ranked = spec.plans.map((entry) => worth(spec, entry)).sort((a, b) => b - a);
    const gains = spec.plans.flatMap((entry) => entry.outcomes.map((outcome) => outcome.gain));
    return (
      isText(spec.title, 60) &&
      isText(spec.story, 220) &&
      isText(spec.unit, 24) &&
      spec.ask === plan.ask &&
      (plan.ask === "safe" ? spec.target > 0 : spec.target === 0) &&
      spec.plans.length === plan.plans &&
      allDifferent(spec.plans.map((entry) => entry.name)) &&
      spec.plans.every(
        ({ name, outcomes }) =>
          isText(name, 32) &&
          outcomes.length >= plan.outcomes[0] &&
          outcomes.length <= plan.outcomes[1] &&
          allDifferent(outcomes.map((outcome) => outcome.label)) &&
          outcomes.every(({ label, chance, gain }) => isText(label, 32) && chance > 0 && chance % plan.step === 0 && Number.isInteger(gain) && Math.abs(gain) <= 200) &&
          new Set(outcomes.map((outcome) => outcome.gain)).size === outcomes.length &&
          outcomes.reduce((sum, outcome) => sum + outcome.chance, 0) === 100,
      ) &&
      (plan.losses ? gains.some((gain) => gain < 0) : gains.every((gain) => gain >= 0)) &&
      // One plan is clearly best.
      ranked[0] - ranked[1] >= (spec.ask === "average" ? 2 : plan.step)
    );
  },
  key: (spec) => `${spec.title} ${spec.plans.map((entry) => worth(spec, entry)).join("-")}`,
};
