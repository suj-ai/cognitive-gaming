import { isText, numberOptions, type PuzzleKind } from "@/games/climb/kind";
import { pick, randomInt, retry, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type LinkKind = "mesh" | "belt" | "crossed";
export type Turn = "clockwise" | "anticlockwise";
export const ASKS = ["direction", "twins", "fastest", "turns", "both", "reverse", "match"] as const;
export type Ask = (typeof ASKS)[number];

/** One machine. Claude or the generator designs it, and everything else is worked out from it. */
export type GearSpec = {
  title: string;
  story: string;
  /** Teeth on each gear, from gear 1 to the last. */
  teeth: number[];
  /** How each gear drives the next one. One fewer than the gears. */
  links: LinkKind[];
  /** Presses one more gear against the last two, which jams the machine. */
  jammed: boolean;
  firstTurns: Turn;
  /** Full turns of gear 1. In "reverse" questions, the turns of the last gear. */
  turns: number;
  ask: Ask;
};

export type Gear = { x: number; y: number; radius: number; teeth: number; label: string };
export type GearLink = { from: number; to: number; kind: LinkKind };
export type Machine = {
  gears: Gear[];
  links: GearLink[];
  /** 1 is clockwise and -1 anticlockwise. Null when the machine is stuck. */
  directions: Array<1 | -1> | null;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
};

export const TEETH = [10, 12, 15, 16, 18, 20, 24, 30] as const;
const JAM_TEETH = 15;
const PIXELS_PER_TOOTH = 1.8;
const BELT_GAP = 44;
const CLEAR = 6;
const STUCK = "Nothing moves";

type Plan = { gears: [min: number, max: number]; links: LinkKind[]; asks: Ask[]; jams: boolean };

/** What each level may use. Direction alone is only for the first two levels. */
export const gearPlan = (level: number): Plan =>
  [
    { gears: [2, 3], links: ["mesh"], asks: ["direction"], jams: false },
    { gears: [4, 5], links: ["mesh", "belt"], asks: ["direction"], jams: false },
    { gears: [4, 5], links: ["mesh", "belt"], asks: ["twins"], jams: false },
    { gears: [4, 5], links: ["mesh", "belt", "crossed"], asks: ["fastest", "twins"], jams: false },
    { gears: [2, 3], links: ["mesh", "belt"], asks: ["turns"], jams: false },
    { gears: [4, 5], links: ["mesh", "belt", "crossed"], asks: ["turns"], jams: false },
    { gears: [4, 5], links: ["mesh", "belt", "crossed"], asks: ["both"], jams: false },
    { gears: [4, 6], links: ["mesh", "belt", "crossed"], asks: ["both"], jams: true },
    { gears: [5, 6], links: ["mesh", "belt", "crossed"], asks: ["reverse"], jams: false },
    { gears: [6, 7], links: ["mesh", "belt", "crossed"], asks: ["match", "reverse"], jams: false },
  ][clampLevel(level) - 1] as Plan;

/** Spreads the first gear's direction along every link. Null when links disagree. */
export function solveGears(count: number, links: GearLink[], first: 1 | -1): Array<1 | -1> | null {
  const directions: Array<1 | -1 | 0> = Array.from({ length: count }, () => 0);
  directions[0] = first;
  for (let pass = 0; pass < count; pass += 1) {
    for (const { from, to, kind } of links) {
      const flip = kind === "belt" ? 1 : -1;
      if (directions[from] && !directions[to]) directions[to] = (directions[from] * flip) as 1 | -1;
      if (directions[to] && !directions[from]) directions[from] = (directions[to] * flip) as 1 | -1;
      if (directions[from] && directions[to] && directions[from] * flip !== directions[to]) return null;
    }
  }
  return directions as Array<1 | -1>;
}

const gap = (a: Gear, b: Gear) => Math.hypot(a.x - b.x, a.y - b.y) - a.radius - b.radius;

/** Places the gears so that only linked ones touch. Null when they do not fit. */
function layOut({ teeth, links, jammed }: GearSpec): { gears: Gear[]; links: GearLink[] } | null {
  const gears: Gear[] = [];
  const placed: GearLink[] = [];
  const add = (x: number, y: number, count: number) =>
    gears.push({ x, y, radius: count * PIXELS_PER_TOOTH, teeth: count, label: String(gears.length + 1) });
  add(0, 0, teeth[0]);
  links.forEach((kind, index) => {
    const previous = gears[index];
    const distance = previous.radius + teeth[index + 1] * PIXELS_PER_TOOTH + (kind === "mesh" ? 0 : BELT_GAP);
    const angle = index % 2 === 0 ? 0.6 : -0.6;
    add(previous.x + Math.cos(angle) * distance, previous.y + Math.sin(angle) * distance, teeth[index + 1]);
    placed.push({ from: index, to: index + 1, kind });
  });
  if (jammed) {
    // Three gears that all touch cannot turn. Place one against the last pair.
    if (links.at(-1) !== "mesh") return null;
    const [a, b] = gears.slice(-2);
    const radius = JAM_TEETH * PIXELS_PER_TOOTH;
    const [toA, toB, apart] = [a.radius + radius, b.radius + radius, Math.hypot(b.x - a.x, b.y - a.y)];
    const along = (toA ** 2 - toB ** 2 + apart ** 2) / (2 * apart);
    const aside = Math.sqrt(toA ** 2 - along ** 2);
    const [ux, uy] = [(b.x - a.x) / apart, (b.y - a.y) / apart];
    const free = [1, -1]
      .map((side) => ({ x: a.x + ux * along - uy * aside * side, y: a.y + uy * along + ux * aside * side }))
      .find((spot) => gears.slice(0, -2).every((gear) => Math.hypot(gear.x - spot.x, gear.y - spot.y) > gear.radius + radius + CLEAR));
    if (!free) return null;
    const last = gears.length;
    add(free.x, free.y, JAM_TEETH);
    placed.push({ from: last - 2, to: last, kind: "mesh" }, { from: last - 1, to: last, kind: "mesh" });
  }
  const linked = (a: number, b: number) => placed.some((link) => link.from === a && link.to === b);
  for (let a = 0; a < gears.length; a += 1) {
    for (let b = a + 1; b < gears.length; b += 1) if (!linked(a, b) && gap(gears[a], gears[b]) < CLEAR) return null;
  }
  return { gears, links: placed };
}

const WORD = { 1: "clockwise", [-1]: "anticlockwise" } as const;
const times = (count: number) => (count === 1 ? "once" : count === 2 ? "twice" : `${count} times`);
const turnsOf = (count: number) => `${count} ${count === 1 ? "turn" : "turns"}`;
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** Works out the whole question from the design. Null when it has no single, whole answer. */
export function buildMachine(spec: GearSpec): Machine | null {
  if (spec.links.length !== spec.teeth.length - 1 || spec.teeth.length < 2) return null;
  const drawn = layOut(spec);
  if (!drawn) return null;
  const { gears, links } = drawn;
  const first = spec.firstTurns === "clockwise" ? 1 : -1;
  const directions = solveGears(gears.length, links, first);
  const last = gears.length - 1;
  const [drive, driven] = [spec.teeth[0], spec.teeth.at(-1)!];
  const flips = spec.links.filter((kind) => kind !== "belt").length;
  const path = `Touching gears and crossed belts reverse the turn. Straight belts keep it. This path reverses ${times(flips)}`;
  const done = (question: string, options: string[], answer: string, explanation: string): Machine | null =>
    new Set(options).size === options.length && options.length >= 2 && options.includes(answer)
      ? { gears, links, directions, question, options, answer, explanation }
      : null;

  if (spec.ask === "direction") {
    if (!directions) return null;
    const answer = capital(WORD[directions[last]]);
    return done(
      `Gear 1 turns ${spec.firstTurns}. Which way does gear ${last + 1} turn?`,
      ["Clockwise", "Anticlockwise"],
      answer,
      `${path}, so the last gear turns ${answer.toLowerCase()}.`,
    );
  }
  if (spec.ask === "twins") {
    if (!directions) return null;
    const same = gears.filter((_, index) => index > 0 && directions[index] === first);
    const options = Array.from({ length: last + 1 }, (_, index) => String(index));
    return done(
      "How many other gears turn the same way as gear 1?",
      options,
      String(same.length),
      same.length === 0
        ? "Every other gear turns the opposite way."
        : `${same.map((gear) => `Gear ${gear.label}`).join(", ")} ${same.length === 1 ? "turns" : "turn"} the same way. Each touch or crossed belt reverses the turn, and a straight belt keeps it.`,
    );
  }
  if (spec.ask === "fastest") {
    const fewest = Math.min(...spec.teeth);
    if (!directions || spec.teeth.filter((count) => count === fewest).length !== 1) return null;
    const answer = `Gear ${spec.teeth.indexOf(fewest) + 1}`;
    return done(
      "Which gear spins fastest?",
      gears.map((gear) => `Gear ${gear.label}`),
      answer,
      `Every edge moves at the same speed, so the gear with the fewest teeth makes the most turns. That is ${answer.toLowerCase()}, with ${fewest} teeth.`,
    );
  }
  if (spec.ask === "match") {
    if (!directions) return null;
    const fits = gears.filter((gear, index) => index > 0 && directions[index] === first && gear.teeth < drive);
    if (fits.length !== 1) return null;
    return done(
      "Which gear turns the same way as gear 1, but faster?",
      gears.slice(1).map((gear) => `Gear ${gear.label}`),
      `Gear ${fits[0].label}`,
      `Only gear ${fits[0].label} does both. It is reversed an even number of times, and it has ${fits[0].teeth} teeth against ${drive} on gear 1.`,
    );
  }

  // The gears in between pass every tooth along, so only the first and last count.
  const reverse = spec.ask === "reverse";
  const [known, unknown] = reverse ? [driven, drive] : [drive, driven];
  const result = (spec.turns * known) / unknown;
  if (!Number.isInteger(spec.turns) || spec.turns < 1 || !Number.isInteger(result) || result === spec.turns || result > 40) return null;
  const upsideDown = Math.round((spec.turns * unknown) / known);
  const why = `${spec.turns} × ${known} teeth is ${spec.turns * known} teeth, and ${spec.turns * known} ÷ ${unknown} is ${result}. The gears in between only pass the teeth along.`;

  if (spec.ask === "turns") {
    if (!directions) return null;
    return done(
      `Gear 1 makes ${turnsOf(spec.turns)}. How many turns does gear ${last + 1} make?`,
      numberOptions(result, [upsideDown, spec.turns, result * 2]),
      String(result),
      why,
    );
  }
  const other = upsideDown !== result && upsideDown > 0 ? upsideDown : spec.turns;
  const ways = [result, other].sort((a, b) => a - b).flatMap((count) => (["clockwise", "anticlockwise"] as const).map((way) => `${turnsOf(count)} ${way}`));
  if (reverse) {
    if (!directions) return null;
    // The last gear is told to turn this way, so gear 1 follows from it.
    const needed = flips % 2 === 0 ? spec.firstTurns : spec.firstTurns === "clockwise" ? "anticlockwise" : "clockwise";
    return done(
      `Gear ${last + 1} must make ${turnsOf(spec.turns)} ${needed}. What must gear 1 do?`,
      ways,
      `${turnsOf(result)} ${spec.firstTurns}`,
      `Work backwards. ${why} ${path}, so gear 1 turns ${spec.firstTurns}.`,
    );
  }
  const asked = spec.jammed ? last : last + 1;
  return done(
    `Gear 1 is pushed for ${turnsOf(spec.turns)} ${spec.firstTurns}. What does gear ${asked} do?`,
    [...ways, STUCK],
    directions ? `${turnsOf(result)} ${WORD[directions[last]]}` : STUCK,
    directions
      ? `${why} ${path}, so it turns ${WORD[directions[last]]}.`
      : `Gears ${last - 1}, ${last} and ${last + 1} all touch each other. Two of them would have to turn the same way, and touching gears cannot, so the machine jams.`,
  );
}

const STORIES = [
  ["The Clock Tower", "The big hand has stopped, and you are checking the gears behind it."],
  ["The Toy Factory", "This machine paints wooden trains as they roll by."],
  ["The Windmill", "Wind turns the first gear, and the last one grinds the grain."],
  ["The Drawbridge", "The last gear lifts the bridge when a boat comes."],
  ["The Juice Press", "Oranges wait in a row for the last gear to turn."],
  ["The Carousel", "Music is ready. Now the gears have to carry the turn across."],
  ["The Telescope", "The last gear points the telescope at the Moon."],
  ["The Bicycle Workshop", "Someone has built a very odd bicycle out of spare parts."],
] as const;

function design(level: number, rng: Rng): GearSpec {
  const plan = gearPlan(level);
  return retry(() => {
    const ask = pick(rng, plan.asks);
    const jammed = plan.jams && rng() < 0.35;
    const count = randomInt(rng, plan.gears[0], plan.gears[1]);
    const [title, story] = pick(rng, STORIES);
    const spec: GearSpec = {
      title,
      story,
      ask,
      jammed,
      teeth: Array.from({ length: count }, () => pick(rng, TEETH)),
      links: Array.from({ length: count - 1 }, () => (plan.links.length > 1 && rng() < 0.45 ? pick(rng, plan.links.slice(1)) : "mesh")),
      firstTurns: rng() < 0.5 ? "clockwise" : "anticlockwise",
      turns: randomInt(rng, 1, 12),
    };
    return gearKind.fits(spec, level) ? spec : null;
  });
}

export const gearKind: PuzzleKind<GearSpec> = {
  id: "gear-works",
  rounds: 8,
  ladder: [
    "Two or three gears. Which way does the last one turn?",
    "Longer machines, with belts",
    "Count the gears that turn the same way",
    "Crossed belts, and which gear is fastest",
    "Use the teeth to count full turns",
    "Count turns through a long machine",
    "Work out the turns and the direction together",
    "Some machines are jammed",
    "Work backwards from the last gear",
    "Seven gears, and two rules at once",
  ],
  builtIn: (level, { rng }) => design(level, rng),
  fits: (spec, level) => {
    const plan = gearPlan(level);
    const machine = buildMachine(spec);
    return (
      machine !== null &&
      isText(spec.title, 60) &&
      isText(spec.story, 200) &&
      plan.asks.includes(spec.ask) &&
      spec.teeth.length >= plan.gears[0] &&
      spec.teeth.length <= plan.gears[1] &&
      spec.teeth.every((count) => (TEETH as readonly number[]).includes(count)) &&
      spec.links.every((kind) => plan.links.includes(kind)) &&
      // From level 2 on, belts are what is new, so they have to be there.
      (plan.links.length === 1 || spec.links.some((kind) => kind !== "mesh") || spec.links.length < 3) &&
      (!spec.jammed || plan.jams)
    );
  },
  key: ({ teeth, links, ask, jammed }) => `${ask} ${teeth.join("-")} ${links.map((kind) => kind[0]).join("")}${jammed ? " jam" : ""}`,
};
