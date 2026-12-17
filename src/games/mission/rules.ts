import { pick, randomInt, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";
import type { Grade, InputKind } from "@/lib/training/types";

/**
 * The rules of the three missions. Claude chooses a rule from these parts and writes
 * the story. This file decides what is allowed, writes the instruction and builds
 * the shapes, so every wave is fair whoever planned it.
 */

export const SHAPES = ["circle", "square", "triangle", "star", "hexagon", "diamond"] as const;
export const COLORS = ["violet", "orange", "teal", "navy"] as const;
export const PATTERNS = ["plain", "striped", "dotted"] as const;
export type Shape = (typeof SHAPES)[number];
export type Color = (typeof COLORS)[number];
export type Pattern = (typeof PATTERNS)[number];
export type Item = { shape: Shape; color: Color; pattern: Pattern };
export type Feature = keyof Item;

export type DockRule = {
  kind: "dock";
  sortBy: "shape" | "color";
  docks: string[];
  leave: { feature: Feature; value: string };
};
export type SignalRule = { kind: "signal"; shape: Shape | null; color: Color | null; pattern: Pattern | null };
export type EchoRule = { kind: "echo"; match: "shape" | "color" | "both" };
export type Rule = DockRule | SignalRule | EchoRule;
export type MissionKind = Rule["kind"];

export type Wave = { title: string; story: string; hint: string; rule: Rule };

export type Stimulus = {
  item: Item;
  /** False for something to leave alone. */
  target: boolean;
  /** The right dock, for a target in Shape Dock. */
  dock: number | null;
  /** Where a signal appears on a 3 by 3 grid. */
  cell: number;
  /** In Echo Lab, the first shapes have nothing to match yet and are not scored. */
  lead: boolean;
};

export const WAVES = 4;
export const ROUNDS = 12;

const VALUES: Record<Feature, readonly string[]> = { shape: SHAPES, color: COLORS, pattern: PATTERNS };
const FEATURES: Feature[] = ["shape", "color", "pattern"];

// ---------------------------------------------------------------- difficulty

export const dockCount = (level: number) => (level <= 2 ? 2 : level <= 5 ? 3 : 4);
export const signalFeatures = (level: number) => (level <= 4 ? 1 : level <= 7 ? 2 : 3);
export const echoBack = (level: number) => (level <= 6 ? 1 : level <= 8 ? 2 : 3);
/** Grey shapes that get in the way in Signal Switch. */
export const clutter = (level: number) => Math.max(0, Math.min(5, level - 3));

/** Moving a hand in the air is slower than a finger or a mouse. */
const HAND_TIME = 1.8;

/** How long a shape stays. Higher levels and older grades get less, and young students get more. */
export function timeAllowed(kind: MissionKind, level: number, grade: Grade, input: InputKind): number {
  const step = clampLevel(level) - 1;
  const base = { dock: 5200 - 320 * step, signal: 2000 - 110 * step, echo: 2600 - 120 * step }[kind];
  const gradeStep = grade < 6 ? grade - 6 : (grade - 6) % 3;
  return Math.round(base * (1 - 0.04 * gradeStep) * (input === "hand" ? HAND_TIME : 1));
}

export const gapMs = (rng: Rng) => randomInt(rng, 450, 800);

// ---------------------------------------------------------------- words

const plural = (shape: string) => `${shape}s`;

export function describe({ shape, color, pattern }: Item): string {
  return `${pattern === "plain" ? "" : `${pattern} `}${color} ${shape}`;
}

const describeSome = (some: Partial<Record<Feature, string | null>>) =>
  [some.pattern, some.color, some.shape ? plural(some.shape) : "shapes"].filter(Boolean).join(" ");

/** The instruction students follow. Always written here, never by Claude. */
export function ruleText(rule: Rule, level: number): string {
  if (rule.kind === "dock") {
    return `Move each shape to the dock with the same ${rule.sortBy === "shape" ? "outline" : "color"}. Leave ${describeSome({ [rule.leave.feature]: rule.leave.value })} alone.`;
  }
  if (rule.kind === "signal") return `Catch ${describeSome(rule)}. Leave everything else alone.`;
  const back = echoBack(level);
  const what = rule.match === "both" ? "shape and color are" : `${rule.match} is`;
  return `Press Match when the ${what} the same as ${back === 1 ? "the one just before" : `${back} shapes ago`}.`;
}

export function builtInHint(rule: Rule, level: number): string {
  if (rule.kind === "dock") return `Look for ${describeSome({ [rule.leave.feature]: rule.leave.value })} first, and leave them alone.`;
  if (rule.kind === "signal") return "Say the rule in your head before each shape shows up.";
  return echoBack(level) === 1 ? "Name each shape quietly as it appears." : `Keep the last ${echoBack(level)} in a little chain and swap the oldest one out.`;
}

// ---------------------------------------------------------------- checks

/** Whether a rule can be played at this level. Claude's rules go through this too. */
export function isPlayable(rule: Rule, level: number): boolean {
  if (rule.kind === "dock") {
    const { sortBy, docks, leave } = rule;
    return (
      docks.length === dockCount(level) &&
      new Set(docks).size === docks.length &&
      docks.every((dock) => VALUES[sortBy].includes(dock)) &&
      leave.feature !== sortBy &&
      VALUES[leave.feature].includes(leave.value)
    );
  }
  if (rule.kind === "signal") {
    const used = FEATURES.filter((feature) => rule[feature] !== null);
    return used.length >= 1 && used.length <= signalFeatures(level) && used.every((feature) => VALUES[feature].includes(rule[feature]!));
  }
  // Matching both at once is easier to rule out, so it waits for three back.
  return rule.match !== "both" || level >= 8;
}

// ---------------------------------------------------------------- shapes

const randomItem = (rng: Rng): Item => ({ shape: pick(rng, SHAPES), color: pick(rng, COLORS), pattern: pick(rng, PATTERNS) });
const otherThan = (rng: Rng, feature: Feature, value: string) => pick(rng, VALUES[feature].filter((item) => item !== value));

/** True and false in random order, without a long run of things to leave alone. */
function targetOrder(rng: Rng, total: number, decoys: number): boolean[] {
  for (;;) {
    const order = shuffle(rng, Array.from({ length: total }, (_, index) => index >= decoys));
    if (!order.map((target) => (target ? "t" : "d")).join("").includes("dddd")) return order;
  }
}

function dockDeck(rule: DockRule, level: number, rng: Rng): Stimulus[] {
  const decoys = Math.round(ROUNDS * Math.min(0.35, 0.2 + 0.015 * level));
  return targetOrder(rng, ROUNDS, decoys).map((target) => {
    const dock = randomInt(rng, 0, rule.docks.length - 1);
    const { feature, value } = rule.leave;
    const item = {
      ...randomItem(rng),
      [rule.sortBy]: rule.docks[dock],
      [feature]: target ? otherThan(rng, feature, value) : value,
    } as Item;
    return { item, target, dock: target ? dock : null, cell: 4, lead: false };
  });
}

function signalDeck(rule: SignalRule, level: number, rng: Rng): Stimulus[] {
  const used = FEATURES.filter((feature) => rule[feature] !== null);
  const wanted = Object.fromEntries(used.map((feature) => [feature, rule[feature]]));
  const decoys = Math.round(ROUNDS * Math.min(0.5, 0.3 + 0.02 * level));
  return targetOrder(rng, ROUNDS, decoys).map((target) => {
    const item = { ...randomItem(rng), ...wanted } as Item;
    if (!target) {
      // A near miss: every part of the rule fits except one.
      const wrong = pick(rng, used);
      Object.assign(item, { [wrong]: otherThan(rng, wrong, rule[wrong]!) });
    }
    return { item, target, dock: null, cell: randomInt(rng, 0, 8), lead: false };
  });
}

export function echoes(rule: EchoRule, a: Item, b: Item): boolean {
  const shape = a.shape === b.shape;
  const color = a.color === b.color;
  return rule.match === "shape" ? shape : rule.match === "color" ? color : shape && color;
}

function echoDeck(rule: EchoRule, level: number, rng: Rng): Stimulus[] {
  const back = echoBack(level);
  const order = targetOrder(rng, ROUNDS, 7);
  const items: Item[] = Array.from({ length: back }, () => ({ ...randomItem(rng), pattern: "plain" }));
  for (const target of order) {
    const before = items[items.length - back];
    const item: Item = { ...randomItem(rng), pattern: "plain" };
    if (target) {
      if (rule.match !== "color") item.shape = before.shape;
      if (rule.match !== "shape") item.color = before.color;
    } else {
      const change: Feature = rule.match === "both" ? pick(rng, ["shape", "color"] as const) : rule.match;
      if (rule.match === "both") Object.assign(item, { shape: before.shape, color: before.color });
      Object.assign(item, { [change]: otherThan(rng, change, before[change]) });
    }
    items.push(item);
  }
  return items.map((item, index) => ({
    item,
    target: index >= back && order[index - back],
    dock: null,
    cell: 4,
    lead: index < back,
  }));
}

export function buildDeck(rule: Rule, level: number, rng: Rng = Math.random): Stimulus[] {
  if (rule.kind === "dock") return dockDeck(rule, level, rng);
  if (rule.kind === "signal") return signalDeck(rule, level, rng);
  return echoDeck(rule, level, rng);
}

// ---------------------------------------------------------------- built-in missions
// Used when Claude is not connected, is too slow, or answers with a rule that cannot be played.

const STORIES: Record<MissionKind, Array<{ title: string; waves: Array<[title: string, story: string]> }>> = {
  dock: [
    {
      title: "The Harbor at High Tide",
      waves: [
        ["First Boats", "Cargo is drifting in. Help the harbor crew unload it."],
        ["Busy Morning", "More boats have arrived, and the docks have changed."],
        ["Rising Water", "The tide is coming up. Sort the cargo before it floats away."],
        ["Last Ship Home", "One more ship, and the harbor can rest."],
      ],
    },
    {
      title: "The Sky Post Office",
      waves: [
        ["Morning Mail", "Parcels are falling from the clouds. Send each one on its way."],
        ["Windy Round", "The wind is up, and the post boxes have moved."],
        ["Express Parcels", "These ones are in a hurry. So are you."],
        ["Final Delivery", "The last bag of the day. Finish it well."],
      ],
    },
  ],
  signal: [
    {
      title: "Night Shift at the Radar Tower",
      waves: [
        ["Warm Up", "The radar is awake. Pick out the signals that matter."],
        ["New Orders", "Control has changed the code. Forget the old one."],
        ["Crossed Lines", "Lookalikes are coming through. Check before you press."],
        ["Last Watch", "One final code before sunrise."],
      ],
    },
    {
      title: "The Deep Sea Scanner",
      waves: [
        ["Going Down", "Lights are blinking in the dark. Find the right ones."],
        ["Changing Current", "The current turned, and so did the rule."],
        ["Glowing Crowd", "Everything glows down here. Only some of it counts."],
        ["Back to the Surface", "One more scan on the way up."],
      ],
    },
  ],
  echo: [
    {
      title: "Signals From a Distant Moon",
      waves: [
        ["First Contact", "A pattern is repeating. Listen for the echo."],
        ["Second Message", "The sender has changed what repeats."],
        ["Static", "Some signals only look like echoes."],
        ["Sign Off", "One last message before the moon sets."],
      ],
    },
    {
      title: "The Memory Vault",
      waves: [
        ["Outer Door", "The lock repeats itself. Catch it when it does."],
        ["Inner Door", "A new lock, with a new kind of repeat."],
        ["The Long Hall", "Hold the chain in mind while it keeps moving."],
        ["The Vault", "One lock left. Stay with it."],
      ],
    },
  ],
};

export function builtInRule(kind: MissionKind, level: number, rng: Rng = Math.random): Rule {
  if (kind === "dock") {
    const sortBy = pick(rng, ["shape", "color"] as const);
    const feature = pick(rng, FEATURES.filter((item) => item !== sortBy));
    // Plain is hard to notice, so something striped or dotted is left instead.
    const values = VALUES[feature].filter((value) => value !== "plain");
    return {
      kind,
      sortBy,
      docks: shuffle(rng, VALUES[sortBy]).slice(0, dockCount(level)),
      leave: { feature, value: pick(rng, values) },
    };
  }
  if (kind === "signal") {
    const item = randomItem(rng);
    const used = shuffle(rng, FEATURES).slice(0, signalFeatures(level));
    const part = <F extends Feature>(feature: F) => (used.includes(feature) ? item[feature] : null);
    return { kind, shape: part("shape"), color: part("color"), pattern: part("pattern") };
  }
  return { kind, match: pick(rng, level >= 8 ? (["shape", "color", "both"] as const) : (["shape", "color"] as const)) };
}

export function builtInWave(kind: MissionKind, index: number, level: number, theme: number, rng: Rng = Math.random): Wave {
  const stories = STORIES[kind];
  const [title, story] = stories[theme % stories.length].waves[index];
  const rule = builtInRule(kind, level, rng);
  return { title, story, hint: builtInHint(rule, level), rule };
}

export const builtInTitle = (kind: MissionKind, theme: number) => STORIES[kind][theme % STORIES[kind].length].title;
export const THEMES = 2;
