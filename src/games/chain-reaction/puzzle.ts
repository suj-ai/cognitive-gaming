import { allDifferent, isText, type PuzzleKind } from "@/games/climb/kind";
import { pick, retry, shuffle } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

/** "same": when one goes up, so does the other. "opposite": when one goes up, the other goes down. */
export type Effect = "same" | "opposite";
export type ChainSpec = {
  title: string;
  story: string;
  things: string[];
  /** Numbers are places in `things`, from 0. Never goes round in a circle. */
  links: Array<{ from: number; to: number; effect: Effect }>;
  push: { thing: number; way: "up" | "down" };
  ask: number;
};
export const OUTCOMES = ["It goes up", "It goes down", "Nothing changes", "It could go either way"] as const;
export type Outcome = (typeof OUTCOMES)[number];

export const chainPlan = (level: number): { things: number; links: number; steps: number; outcomes: Outcome[]; paths: "one" | "agree" | "any" } => {
  const [up, down, none, either] = OUTCOMES;
  return (
    [
      { things: 3, links: 2, steps: 2, outcomes: [up, down], paths: "one" },
      { things: 4, links: 3, steps: 3, outcomes: [up, down], paths: "one" },
      { things: 5, links: 4, steps: 3, outcomes: [up, down], paths: "one" },
      { things: 5, links: 4, steps: 4, outcomes: [up, down], paths: "one" },
      { things: 5, links: 4, steps: 2, outcomes: [up, down, none], paths: "one" },
      { things: 6, links: 5, steps: 3, outcomes: [up, down, none], paths: "one" },
      { things: 5, links: 5, steps: 2, outcomes: [up, down], paths: "agree" },
      { things: 6, links: 6, steps: 2, outcomes: [up, down, either], paths: "any" },
      { things: 7, links: 8, steps: 3, outcomes: [up, down, none, either], paths: "any" },
      { things: 8, links: 10, steps: 3, outcomes: [up, down, none, either], paths: "any" },
    ] satisfies Array<ReturnType<typeof chainPlan>>
  )[clampLevel(level) - 1];
};

/** Every way from the push to the question. Each one is a list of links. */
export function pathsIn({ links, push, ask }: ChainSpec): Array<ChainSpec["links"]> {
  const walk = (at: number, walked: ChainSpec["links"]): Array<ChainSpec["links"]> =>
    at === ask
      ? [walked]
      : links.filter((link) => link.from === at && !walked.includes(link) && walked.length < links.length).flatMap((link) => walk(link.to, [...walked, link]));
  return walk(push.thing, []);
}

export function chainOutcome(spec: ChainSpec): Outcome {
  const ways = new Set(
    pathsIn(spec).map((path) => {
      const flips = path.filter((link) => link.effect === "opposite").length;
      return (flips % 2 === 0) === (spec.push.way === "up") ? OUTCOMES[0] : OUTCOMES[1];
    }),
  );
  return ways.size === 0 ? OUTCOMES[2] : ways.size === 2 ? OUTCOMES[3] : [...ways][0];
}

const goesRound = ({ things, links }: ChainSpec) => {
  const reaches = (from: number, to: number, depth: number): boolean =>
    depth > 0 && links.some((link) => link.from === from && (link.to === to || reaches(link.to, to, depth - 1)));
  return things.some((_, index) => reaches(index, index, things.length));
};

export const linkText = ({ things }: ChainSpec, { from, to, effect }: ChainSpec["links"][number]) =>
  `More ${things[from]} means ${effect === "same" ? "more" : "less"} ${things[to]}.`;

export function explainChain(spec: ChainSpec): string {
  const paths = pathsIn(spec);
  const { things, push, ask } = spec;
  if (paths.length === 0) return `No path leads from ${things[push.thing]} to ${things[ask]}, so it does not change.`;
  return paths
    .slice(0, 3)
    .map((path) => {
      let up = push.way === "up";
      const steps = path.map((link) => {
        up = link.effect === "same" ? up : !up;
        return `${up ? "more" : "less"} ${things[link.to]}`;
      });
      return `${push.way === "up" ? "More" : "Less"} ${things[push.thing]}, then ${steps.join(", then ")}.`;
    })
    .join(" ")
    .concat(paths.length > 1 && chainOutcome(spec) === OUTCOMES[3] ? " The paths pull in different directions, so you cannot tell." : "");
}

/** Webs that are true to life. Levels use a part of one. */
type WebLink = [from: string, effect: Effect, to: string];
const INVENTION = { title: "The Inventor's Machine", story: "Nobody remembers what this machine is for. Only how its parts push each other." };
const PARTS = ["blue steam", "bell sounds", "fan speed", "green light", "bubbles", "warm air", "marbles", "magnet power", "sparks", "humming"];
const WEBS: Array<{ title: string; story: string; links: WebLink[] }> = [
  {
    title: "The Pond",
    story: "Everything in this pond depends on something else.",
    links: [["sunlight", "same", "algae"], ["algae", "same", "water fleas"], ["water fleas", "same", "small fish"], ["small fish", "same", "heron visits"], ["shade from trees", "opposite", "algae"], ["big fish", "opposite", "small fish"], ["fishing", "opposite", "big fish"], ["algae", "opposite", "clear water"], ["clear water", "same", "pond visitors"], ["fertiliser from fields", "same", "algae"]],
  },
  {
    title: "The Busy City",
    story: "The mayor wants to know what one change would do.",
    links: [["bus routes", "same", "bus passengers"], ["bus passengers", "opposite", "cars on the road"], ["cars on the road", "same", "traffic noise"], ["cars on the road", "same", "air pollution"], ["air pollution", "opposite", "people walking"], ["street trees", "opposite", "air pollution"], ["traffic noise", "opposite", "good sleep"], ["bus fares", "opposite", "bus passengers"], ["cycle lanes", "opposite", "cars on the road"], ["people walking", "same", "street shop sales"]],
  },
  {
    title: "Exam Week",
    story: "Small habits push each other around.",
    links: [["screen time at night", "opposite", "sleep"], ["sleep", "same", "attention in class"], ["attention in class", "same", "things remembered"], ["things remembered", "opposite", "last minute cramming"], ["last minute cramming", "opposite", "sleep the night before"], ["exercise", "same", "sleep"], ["evening coffee", "opposite", "sleep"], ["noise at home", "opposite", "attention in class"], ["regular revision", "same", "things remembered"], ["attention in class", "opposite", "careless mistakes"]],
  },
  {
    title: "The Forest",
    story: "Rangers are planning a change in this forest.",
    links: [["rain", "same", "grass"], ["grass", "same", "deer"], ["wolves", "opposite", "deer"], ["deer", "opposite", "young trees"], ["young trees", "same", "songbirds"], ["songbirds", "opposite", "caterpillars"], ["forest fires", "opposite", "young trees"], ["rain", "opposite", "forest fires"], ["hunting", "opposite", "wolves"], ["young trees", "same", "shade"]],
  },
];

export const chainKind: PuzzleKind<ChainSpec> = {
  id: "chain-reaction",
  rounds: 6,
  ladder: [
    "Two links in a chain",
    "Three links in a chain",
    "Some links are not part of the path",
    "Four links in a chain",
    "Sometimes nothing changes",
    "Longer webs, where nothing may change",
    "Two paths that agree",
    "Two paths that may disagree",
    "Seven things, and every answer is possible",
    "Eight things in one web",
  ],
  builtIn: (level, { rng }) => {
    const plan = chainPlan(level);
    const check = ({ title, story }: { title: string; story: string }, links: WebLink[]): ChainSpec | null => {
      const things = [...new Set(links.flatMap(([from, , to]) => [from, to]))];
      const numbered = links.map(([from, effect, to]) => ({ from: things.indexOf(from), to: things.indexOf(to), effect }));
      const questions = things.flatMap((_, thing) => things.map((__, ask) => ({ thing, ask })));
      for (const { thing, ask } of shuffle(rng, questions)) {
        const spec: ChainSpec = { title, story, things, links: numbered, push: { thing, way: rng() < 0.5 ? "up" : "down" }, ask };
        if (chainKind.fits(spec, level)) return spec;
      }
      return null;
    };
    return retry(() => {
      // Two paths between the same things are rare in these webs, so an invented machine stands in.
      if (level >= 7 && rng() < 0.3) {
        const names = shuffle(rng, PARTS).slice(0, plan.things);
        const pairs = names.flatMap((from, at) => names.slice(at + 1).map((to): WebLink => [from, rng() < 0.5 ? "same" : "opposite", to]));
        return check(INVENTION, shuffle(rng, pairs).slice(0, plan.links));
      }
      const web = pick(rng, WEBS);
      const chosen = [pick(rng, web.links)];
      while (chosen.length < plan.links) {
        const near = web.links.filter((link) => !chosen.includes(link) && chosen.some(([from, , to]) => [from, to].includes(link[0]) || [from, to].includes(link[2])));
        if (near.length === 0) return null;
        chosen.push(pick(rng, near));
      }
      return check(web, shuffle(rng, chosen));
    });
  },
  fits: (spec, level) => {
    const plan = chainPlan(level);
    const isPlace = (value: number) => Number.isInteger(value) && value >= 0 && value < spec.things.length;
    if (
      !isText(spec.title, 60) ||
      !isText(spec.story, 200) ||
      spec.things.length !== plan.things ||
      !allDifferent(spec.things) ||
      !spec.things.every((thing) => isText(thing, 32)) ||
      spec.links.length !== plan.links ||
      !spec.links.every((link) => isPlace(link.from) && isPlace(link.to) && link.from !== link.to) ||
      new Set(spec.links.map((link) => `${link.from} ${link.to}`)).size !== spec.links.length ||
      !spec.things.every((_, index) => spec.links.some((link) => link.from === index || link.to === index)) ||
      !isPlace(spec.push.thing) ||
      !isPlace(spec.ask) ||
      spec.ask === spec.push.thing ||
      goesRound(spec)
    ) {
      return false;
    }
    const paths = pathsIn(spec);
    const outcome = chainOutcome(spec);
    return (
      plan.outcomes.includes(outcome) &&
      (paths.length === 0 || Math.max(...paths.map((path) => path.length)) >= plan.steps) &&
      (plan.paths !== "one" || paths.length <= 1) &&
      (plan.paths !== "agree" || paths.length >= 2) &&
      // "Either way" needs a real pull in both directions, and the harder webs need more than one path.
      (level !== 8 || paths.length >= 2)
    );
  },
  key: (spec) => `${spec.title}: ${spec.things[spec.push.thing]} ${spec.push.way}, ${spec.things[spec.ask]}`,
};
