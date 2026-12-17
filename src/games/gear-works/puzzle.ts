import { pick, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type Gear = { x: number; y: number; radius: number; label: string };
export type GearLink = { from: number; to: number; kind: "mesh" | "belt" | "crossed" };

export type GearRound = {
  gears: Gear[];
  links: GearLink[];
  /** 1 is clockwise and -1 anticlockwise. Null when the machine is stuck. */
  directions: Array<1 | -1> | null;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
};

/** Spreads the first gear's direction along every link. Null when links disagree. */
export function solveGears(count: number, links: GearLink[], first: 1 | -1): Array<1 | -1> | null {
  const directions: Array<1 | -1 | 0> = Array.from({ length: count }, () => 0);
  directions[0] = first;
  for (let pass = 0; pass < count; pass += 1) {
    for (const { from, to, kind } of links) {
      const flip = kind === "belt" ? 1 : -1;
      if (directions[from] && !directions[to]) directions[to] = (directions[from] * flip) as 1 | -1;
      if (directions[to] && !directions[from]) directions[from] = (directions[to] * flip) as 1 | -1;
      if (directions[from] && directions[to] && directions[from] * flip !== directions[to]) {
        return null;
      }
    }
  }
  return directions as Array<1 | -1>;
}

const DIRECTION_LABEL = { 1: "Clockwise", [-1]: "Anticlockwise" } as const;

export function buildGearRound(level: number, rng: Rng = Math.random): GearRound {
  const safe = clampLevel(level);
  const count = 2 + Math.ceil(safe / 2);

  return retry(() => {
    const gears: Gear[] = [];
    const links: GearLink[] = [];
    const addGear = (x: number, y: number, radius: number) =>
      gears.push({ x, y, radius, label: String(gears.length + 1) });
    addGear(0, 0, pick(rng, [28, 36, 46]));
    for (let i = 1; i < count; i += 1) {
      const previous = gears[i - 1];
      const radius = pick(rng, [28, 36, 46]);
      const kind =
        safe >= 3 && rng() < 0.35 ? (safe >= 5 && rng() < 0.5 ? "crossed" : "belt") : "mesh";
      const distance = previous.radius + radius + (kind === "mesh" ? 0 : 44);
      const angle = (i % 2 === 0 ? -1 : 1) * 0.6;
      addGear(
        previous.x + Math.cos(angle) * distance,
        previous.y + Math.sin(angle) * distance,
        radius,
      );
      links.push({ from: i - 1, to: i, kind });
    }

    if (safe >= 7 && rng() < 0.3) {
      // Three gears that all touch cannot turn. Place one against the last pair.
      const [a, b] = gears.slice(-2);
      if (links.at(-1)?.kind !== "mesh") return null;
      const radius = 28;
      const [toA, toB] = [a.radius + radius, b.radius + radius];
      const gap = Math.hypot(b.x - a.x, b.y - a.y);
      const along = (toA ** 2 - toB ** 2 + gap ** 2) / (2 * gap);
      const aside = Math.sqrt(toA ** 2 - along ** 2);
      const [ux, uy] = [(b.x - a.x) / gap, (b.y - a.y) / gap];
      const spots = [1, -1].map((side) => ({
        x: a.x + ux * along - uy * aside * side,
        y: a.y + uy * along + ux * aside * side,
      }));
      const last = gears.length;
      const free = spots.find((spot) =>
        gears
          .slice(0, -2)
          .every((gear) => Math.hypot(gear.x - spot.x, gear.y - spot.y) > gear.radius + radius + 8),
      );
      if (!free) return null;
      addGear(free.x, free.y, radius);
      links.push(
        { from: last - 2, to: last, kind: "mesh" },
        { from: last - 1, to: last, kind: "mesh" },
      );
    }

    const first = rng() < 0.5 ? 1 : -1;
    const directions = solveGears(gears.length, links, first);
    const target = gears.length - 1;

    if (directions && safe >= 4 && rng() < 0.3) {
      const radii = gears.map((gear) => gear.radius);
      const smallest = Math.min(...radii);
      if (radii.filter((radius) => radius === smallest).length !== 1) return null;
      const answer = gears[radii.indexOf(smallest)].label;
      const options = shuffle(rng, [
        answer,
        ...shuffle(
          rng,
          gears.map((gear) => gear.label).filter((label) => label !== answer),
        ).slice(0, 3),
      ]).sort();
      return {
        gears,
        links,
        directions,
        question: "Which gear spins fastest?",
        options: options.map((label) => `Gear ${label}`),
        answer: `Gear ${answer}`,
        explanation: `Every edge moves at the same speed, so the smallest gear makes the most turns. That is gear ${answer}.`,
      };
    }

    const options = [
      DIRECTION_LABEL[1],
      DIRECTION_LABEL[-1],
      ...(safe >= 7 ? ["It is stuck"] : []),
    ];
    const answer = directions ? DIRECTION_LABEL[directions[target]] : "It is stuck";
    const flips = links.filter((link) => link.kind !== "belt").length;
    return {
      gears,
      links,
      directions,
      question: `Gear 1 is pushed ${DIRECTION_LABEL[first].toLowerCase()}. What does gear ${gears[target].label} do?`,
      options,
      answer,
      explanation: directions
        ? `Touching gears and crossed belts reverse the turn. Straight belts keep it. This path reverses ${flips === 1 ? "once" : `${flips} times`}, so the last gear turns ${answer.toLowerCase()}.`
        : "Three gears that all touch each other need two neighbours to turn the same way. Touching gears cannot do that, so nothing moves.",
    };
  });
}
