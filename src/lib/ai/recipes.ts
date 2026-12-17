import { z } from "zod";

import { analogyKind, ANALOGY_PROMPT, describeAnalogy } from "@/games/analogies/puzzle";
import { balanceKind, balancePlan } from "@/games/balance-lab/puzzle";
import { bridgeKind, BRIDGE_PROMPT } from "@/games/bridge-word/puzzle";
import { caseKind, casePlan } from "@/games/case-notes/puzzle";
import { chainKind, chainPlan } from "@/games/chain-reaction/puzzle";
import { sorterKind, sorterPlan } from "@/games/claim-sorter/puzzle";
import type { PuzzleKind } from "@/games/climb/kind";
import { dataKind, dataPlan } from "@/games/data-detective/puzzle";
import { deductionKind } from "@/games/deduction/kind";
import { evidenceKind, evidenceTasks, TASK_PROMPT } from "@/games/evidence-board/puzzle";
import { flawKind } from "@/games/flaw-finder/puzzle";
import { ASKS, gearKind, gearPlan, TEETH } from "@/games/gear-works/puzzle";
import { inferenceKind } from "@/games/inference/puzzle";
import { marketKind, marketPlan } from "@/games/market-day/puzzle";
import { FLOWERS, gardenKind, gardenPlan } from "@/games/mirror-garden/puzzle";
import { COLORS, PATTERNS, SHAPES } from "@/games/mission/rules";
import { patternKind, patternPlan } from "@/games/pattern-parade/puzzle";
import { foresightKind, foresightPlan } from "@/games/plan-ahead/puzzle";
import { storyKind } from "@/games/story-scramble/kind";
import { sureKind } from "@/games/sure-or-not/kind";
import { shelfKind, shelfPlan } from "@/games/treasure-shelf/puzzle";
import { twistKind, twistPlan } from "@/games/twist-match/puzzle";
import { whoKind, whoPlan } from "@/games/who-is-it/puzzle";
import { palKind } from "@/games/word-pals/puzzle";
import { soupKind, soupPlan } from "@/games/word-soup/puzzle";

/** A question for the second check, where Claude solves the puzzle without seeing the answer. */
export type Check = { text: string; options: string[]; answer: string };

/**
 * How Claude writes one game's puzzles. Where our code can work out the answer,
 * Claude never gives one. Where it cannot, `checks` sends the puzzle for a second look.
 */
export type Recipe<S = unknown> = {
  kind: PuzzleKind<S>;
  schema: z.ZodType;
  rules: string;
  needs: (level: number) => string;
  /** Turns the answer into a spec, when they differ. */
  toSpec?: (answer: never) => S;
  checks?: (spec: S, level: number) => Check[];
};

const text = z.string();
const scene = { title: text, story: text };
const shape = z.enum(SHAPES);
const color = z.enum(COLORS);
const item = z.object({ shape, color, pattern: z.enum(PATTERNS) });
const question = { prompt: text, answer: text, wrong: z.array(text), hint: text, explanation: text };

const ITEMS = `An item has a shape (${SHAPES.join(", ")}), a color (${COLORS.join(", ")}) and a pattern (${PATTERNS.join(", ")}).`;
const QUESTION = `wrong: exactly 3 wrong options of the same kind and length as the answer. Each one is tempting and clearly wrong. hint: one thinking step, without the answer. explanation: one or two sentences on why the answer is right.`;
const oneOf = (words: readonly string[]) => words.map((word) => `"${word}"`).join(" or ");
const range = ([min, max]: readonly [number, number]) => (min === max ? `exactly ${min}` : `${min} to ${max}`);
const withId = <T extends object>(answer: T) => ({ ...answer, id: "" });

/** Keeps the types of one recipe together, then forgets them for the list. */
const recipe = <S>(entry: Omit<Recipe<S>, "toSpec"> & { toSpec?: (answer: never) => S }) => entry as unknown as Recipe;
const mixed = (options: string[]) => options.map((option) => ({ option, at: Math.random() })).sort((a, b) => a.at - b.at).map((entry) => entry.option);
const asCheck = (words: string, { answer, wrong }: { answer: string; wrong: string[] }): Check[] => [{ text: words, options: mixed([answer, ...wrong]), answer }];

const ladder = (kind: { ladder: readonly string[] }, level: number) => kind.ladder[level - 1];

export const RECIPES: readonly Recipe[] = [
  // ------------------------------------------------ made for one grade, or for young students
  recipe({
    kind: patternKind,
    schema: z.object({ ...scene, rule: z.enum(["repeat", "grow", "double"]), unit: z.array(item), colors: z.array(color) }),
    rules: `The game is Pattern Parade. A row of shapes follows a pattern, and one is missing. ${ITEMS}
- rule "repeat": unit comes again and again. The unit must not repeat inside itself.
- rule "grow": unit has two items. The first one is added once more each time.
- rule "double": unit has two items with different shapes, and colors lists three different colors that repeat on their own.
- colors: an empty list unless rule is "double".`,
    needs: (level) => {
      const plan = patternPlan(level);
      return `rule "${plan.rule}", a unit of exactly ${plan.unit} items with exactly ${plan.different} different ones${plan.patterned ? "" : ', every pattern "plain"'}`;
    },
  }),
  recipe({
    kind: shelfKind,
    schema: z.object({ ...scene, items: z.array(item) }),
    rules: `The game is Treasure Shelf. Students look at a shelf of treasures, then remember them. ${ITEMS} No two items may be the same. Choose items that are easy to mix up at higher levels, such as the same shape in two colors.`,
    needs: (level) => `exactly ${shelfPlan(level).items} items${shelfPlan(level).patterned ? "" : ', every pattern "plain"'}`,
  }),
  recipe({
    kind: twistKind,
    schema: z.object({ ...scene, cells: z.array(z.object({ row: z.int(), col: z.int() })) }),
    rules: `The game is Twist and Match. cells are the squares of one piece on a 5 by 5 grid, with rows and columns from 0 to 4. Every square shares an edge with another one, so the piece is in one part. It must look different when turned.`,
    needs: (level) => `exactly ${twistPlan(level).cells} squares${twistPlan(level).mirrored ? ", and no turn of the piece may equal its mirror image. For example, an L or an S shape works, and a T or a straight line does not" : ""}`,
  }),
  recipe({
    kind: whoKind,
    schema: z.object({
      ...scene,
      suspects: z.array(item),
      clues: z.array(z.object({ feature: z.enum(["shape", "color", "pattern"]), values: z.array(z.enum([...SHAPES, ...COLORS, ...PATTERNS])), is: z.boolean() })),
    }),
    rules: `The game is Who Is It? Suspects are shapes, and clues leave exactly one of them. ${ITEMS} No two suspects may be the same.
- A clue with is true says that the feature is one of values, which has 1 or 2 entries. With is false, values has 1 entry, and the feature is not that.
- All clues together fit exactly one suspect. Every clue is needed: without any one of them, more than one suspect would be left.`,
    needs: (level) => {
      const plan = whoPlan(level);
      return `exactly ${plan.suspects} suspects and ${plan.clues} clues${plan.nots > 0 ? `, at least ${plan.nots} with is false` : ""}${plan.ors > 0 ? `, at least ${plan.ors} with two values` : ""}${plan.patterned ? "" : ', every pattern "plain", and no clue about pattern'}`;
    },
  }),
  recipe({
    kind: palKind,
    schema: z.object({ title: text, ...question }),
    rules: `The game is Word Pals. Students choose the word that fits. prompt: the whole question in one sentence. Every option is one word or two. ${QUESTION}`,
    needs: (level) =>
      [
        "which word rhymes with a given word",
        "which one belongs with two given things",
        "the opposite of a word",
        "a word that means the same",
        "the odd one out of the four options",
        "a sentence with ____ for the missing word",
        "a pair, then half a pair: X is to Y as Z is to ____",
        "which word is stronger or weaker than a given one",
        "which word is built with a beginning or ending such as un, re, less or ful to mean something",
        "one word that has both of two given meanings",
      ][level - 1],
    toSpec: withId,
    checks: (spec) => asCheck(spec.prompt, spec),
  }),
  recipe({
    kind: soupKind,
    schema: z.object({ title: text, clue: text, word: text }),
    rules: `The game is Word Soup. Students build a word from its letters. word: a common word that a Grade 2 student knows, in lower case letters only. clue: one friendly sentence that fits only this word, up to 100 characters, without the word or a part of it. title must not name the word.`,
    needs: (level) => `a word of exactly ${soupPlan(level).letters} letters`,
  }),
  recipe({
    kind: marketKind,
    schema: z.object({ ...scene, items: z.array(z.object({ name: text, price: z.int() })), basket: z.array(text) }),
    rules: `The game is Market Day. Students choose things that cost exactly the coins they have. items: things on one stall, each with a name of one or two words and a whole price. basket: the names of one set of items that adds up. Our code adds up the prices. No smaller set of items may have the same total.`,
    needs: (level) => {
      const plan = marketPlan(level);
      return `exactly ${plan.items} items with different names, prices from ${plan.least} to ${plan.most}, and a basket of exactly ${plan.basket}`;
    },
  }),
  recipe({
    kind: gardenKind,
    schema: z.object({ ...scene, flowers: z.array(z.object({ row: z.int(), col: z.int(), color: z.enum(FLOWERS) })) }),
    rules: `The game is Mirror Garden. flowers stand in one part of a square garden, and the student plants the mirrored part. Rows and columns start at 0. Make the flowers form a small picture or a tidy shape, not a random scatter. No two flowers share a square.`,
    needs: (level) => {
      const { size, mirror, flowers, colors } = gardenPlan(level);
      const half = size / 2 - 1;
      const where = {
        side: `rows 0 to ${size - 1} and columns 0 to ${half}`,
        down: `rows 0 to ${half} and columns 0 to ${size - 1}`,
        turn: `rows 0 to ${half} and columns 0 to ${size - 1}`,
        both: `rows 0 to ${half} and columns 0 to ${half}`,
        diagonal: `rows 0 to ${size - 1}, with the column always smaller than the row`,
      }[mirror];
      return `exactly ${flowers} flowers in exactly ${colors} ${colors === 1 ? "color" : "colors"}, only in ${where}`;
    },
  }),
  recipe({
    kind: caseKind,
    schema: z.object({ ...scene, notes: z.array(z.object({ who: text, did: text, where: text })) }),
    rules: `The game is Case Notes. Students read notes about a harmless mystery, then answer from memory. Each note becomes the sentence "At 9:10, {who} {did} {where}.", in time order.
- who: one first name. did: a past tense phrase such as "fed the parrot". where: a place phrase such as "in the library". No full stops.
- Every who, did and where is different. Do not give two people places or actions that could be mixed up by meaning.`,
    needs: (level) => `exactly ${casePlan(level).notes} notes`,
  }),
  recipe({
    kind: balanceKind,
    schema: z.object({
      ...scene,
      weights: z.array(z.object({ shape, kilos: z.int() })),
      scales: z.array(z.object({ left: z.object({ shapes: z.array(shape), kilos: z.int() }), right: z.object({ shapes: z.array(shape), kilos: z.int() }) })),
      ask: shape,
    }),
    rules: `The game is Balance Lab. Level scales show shapes and loose kilograms, and the student works out what one shape weighs. Think of it as equations.
- weights: the hidden weight of each shape, at least 1. ask: the shape in question.
- scales: each side lists its shapes, with a shape repeated if there are several, and its loose kilos, 0 for none. Both sides weigh the same. The left side has 1 to 4 shapes and the right side 0 to 3.
- The scales together settle what ask weighs. No scale may be left out, and no scale shows a lone shape against its own weight.`,
    needs: (level) => {
      const plan = balancePlan(level);
      return `exactly ${plan.shapes} ${plan.shapes === 1 ? "shape" : "different shapes"} of up to ${plan.heaviest} kg, and ${plan.scales} ${plan.scales === 1 ? "scale" : "scales"}${plan.bothSides ? ", at least one with shapes on both sides" : ""}${plan.combined ? ". Every scale mixes at least two kinds of shape, and no scale alone settles any shape, so they must be combined" : ""}`;
    },
  }),
  recipe({
    kind: sorterKind,
    schema: z.object({ title: text, about: text, items: z.array(z.object({ text, bin: z.enum(["Fact", "Opinion", "Claim", "Evidence", "Reasoning", "Strong Evidence", "Weak Evidence", "Not About the Claim"]), why: text })) }),
    rules: `The game is Claim Sorter. Students sort sentences by what they do in an argument. about: what they are about, in one sentence. items: the sentences, each with its bin and why, one short reason. Every sentence belongs clearly in one bin, and every bin is used.
- Fact can be checked. Opinion is a view or a feeling.
- Claim is the point being argued. Evidence is an observation or a number. Reasoning explains how evidence supports the claim.
- For the strength of evidence, about is the claim itself and starts with "Claim: ". Strong Evidence comes from fair comparisons, many cases or long measurement. Weak Evidence is about the claim, but is one story, very few cases or someone selling something. Not About the Claim is true but does not matter to it.`,
    needs: (level) => `exactly ${sorterPlan(level).items} sentences. The bins are ${oneOf(sorterPlan(level).bins)}`,
    checks: (spec, level) =>
      spec.items.map((entry) => ({ text: `${spec.about} Sentence: "${entry.text}" What is this sentence?`, options: [...sorterPlan(level).bins], answer: entry.bin })),
  }),
  recipe({
    kind: dataKind,
    schema: z.object({ ...scene, unit: text, rows: z.array(z.object({ label: text, value: z.int() })), overTime: z.boolean() }),
    rules: `The game is Data Detective. You write a small set of data. Our code draws the bar chart and writes the statements about it. unit: what was counted, in plural, such as "books". rows: a label of up to 18 characters and a whole value of at least 1. All values differ. overTime: true when the labels are in time order.`,
    needs: (level) => {
      const { rows, fact, largest, overTime } = dataPlan(level);
      const extra = {
        order: "", difference: "", total: "", median: "",
        times: ". At least one value is exactly 2 or 3 times another",
        mean: ". The mean is a whole number that is not one of the values",
        mix: ". The mean is a whole number that is not one of the values, and it differs from the median",
        "above-mean": ". The mean is a whole number that is not one of the values",
        share: ". All values are multiples of 10, and at least two are a whole percentage of the total",
        change: ". All values are multiples of 10, and at least two steps from one row to the next are a whole percentage change",
      }[fact];
      return `exactly ${rows} rows with values up to ${largest}${overTime ? ", in time order" : ""}${extra}`;
    },
  }),
  recipe({
    kind: chainKind,
    schema: z.object({
      ...scene,
      things: z.array(text),
      links: z.array(z.object({ from: z.int(), to: z.int(), effect: z.enum(["same", "opposite"]) })),
      push: z.object({ thing: z.int(), way: z.enum(["up", "down"]) }),
      ask: z.int(),
    }),
    rules: `The game is Chain Reaction. Things in a system push each other up or down. things: short noun phrases that can go up or down, such as "rain" or "cars on the road", up to 30 characters, in lower case. They must read well in "More ... means less ...".
- links: from and to are places in things, starting at 0. effect "same" means that more of one leads to more of the other. "opposite" means that more leads to less. Each link is true in real life, and links never lead round in a circle. Every thing has a link.
- push: the thing that changes first, and which way. ask: the place of the thing the question is about.`,
    needs: (level) => {
      const plan = chainPlan(level);
      const paths = plan.paths === "one" ? "at most one path from push to ask" : plan.paths === "agree" ? "at least two paths from push to ask, all with the same result" : level === 8 ? "at least two paths from push to ask" : "any number of paths from push to ask";
      return `exactly ${plan.things} things and ${plan.links} links, with ${paths}. A path, where there is one, takes at least ${plan.steps} links. The result must be one of: ${plan.outcomes.join(", ")}`;
    },
  }),
  recipe({
    kind: flawKind,
    schema: z.object({ title: text, argument: text, ...question }),
    rules: `The game is Flaw Finder, for Grade 10. Students read an argument that sounds fine and find what is wrong with it. argument: 2 to 5 sentences, up to 450 characters. prompt: always "What is wrong with this argument?". answer and wrong describe a flaw in this very argument, in plain words, up to 140 characters. Never use only the name of a fallacy. ${QUESTION}`,
    needs: (level) => ladder(flawKind, level),
    toSpec: withId,
    checks: (spec) => asCheck(`${spec.argument} ${spec.prompt}`, spec),
  }),
  recipe({
    kind: foresightKind,
    schema: z.object({
      ...scene,
      unit: text,
      ask: z.enum(["average", "safe"]),
      target: z.int(),
      plans: z.array(z.object({ name: text, outcomes: z.array(z.object({ label: text, chance: z.int(), gain: z.int() })) })),
    }),
    rules: `The game is Plan Ahead, for Grade 11. Students choose between plans when nobody knows what will happen. Plans are useful work, such as running a stall or planting seeds. Never betting, money games or prizes.
- unit: what is gained, in plural, up to 24 characters. plans: each has a name and outcomes. chance is a percentage, and the chances of one plan add up to exactly 100. gain is a whole number from -200 to 200. Gains within one plan differ.
- Our code works out the answer. One plan must be clearly best. Often, but not always, let the biggest single gain belong to another plan.`,
    needs: (level) => {
      const plan = foresightPlan(level);
      return `ask "${plan.ask}", ${plan.ask === "safe" ? "a target above 0 that plans reach with different total chances" : "target 0"}, exactly ${plan.plans} plans with ${range(plan.outcomes)} outcomes each, chances in steps of ${plan.step}${plan.losses ? ", and at least one gain below 0" : ", and no gain below 0"}${level === 1 ? ". One plan has a single sure outcome with chance 100" : ""}`;
    },
  }),
  recipe({
    kind: evidenceKind,
    schema: z.object({ title: text, claim: text, study: text, task: z.enum(["strengthen", "weaken", "assume", "design"]), answer: text, wrong: z.array(text), hint: text, explanation: text }),
    rules: `The game is Evidence Board, for Grade 12. Students judge a claim from a study. claim: one sentence. study: 1 to 4 sentences on what was done and found, up to 500 characters. Invented studies are fine, but they must be believable and must not name real people, companies or medicines. task sets the question: ${Object.entries(TASK_PROMPT).map(([task, prompt]) => `"${task}" asks "${prompt}"`).join(", ")}. Options are up to 180 characters. ${QUESTION}`,
    needs: (level) => `${ladder(evidenceKind, level)}. task is ${oneOf(evidenceTasks(level))}`,
    toSpec: withId,
    checks: (spec) => asCheck(`Claim: ${spec.claim} Study: ${spec.study} ${TASK_PROMPT[spec.task]}`, spec),
  }),
  // ------------------------------------------------ shared by several grades
  recipe({
    kind: gearKind,
    schema: z.object({
      ...scene,
      teeth: z.array(z.int()),
      links: z.array(z.enum(["mesh", "belt", "crossed"])),
      jammed: z.boolean(),
      firstTurns: z.enum(["clockwise", "anticlockwise"]),
      turns: z.int(),
      ask: z.enum(ASKS),
    }),
    rules: `The game is Gear Works. You design a machine of gears in a line, and our code draws it and works out the answer. story: what the machine does.
- teeth: one number for each gear, only from ${TEETH.join(", ")}. links: how each gear drives the next, so one fewer than the gears. "mesh" touches and reverses the turn, "belt" keeps it, "crossed" reverses it.
- jammed: presses one more gear against the last two, so nothing can move. Only allowed if the last link is "mesh". Use it about one time in three where it is allowed, and false everywhere else.
- turns: full turns that are given, 1 to 12. For "turns" and "both", turns × first teeth ÷ last teeth is a whole number. For "reverse", turns × last teeth ÷ first teeth is a whole number. The result is at most 40 and differs from turns.
- "fastest": one gear has fewer teeth than all others. "match": exactly one gear turns the same way as gear 1 and has fewer teeth than it.`,
    needs: (level) => {
      const plan = gearPlan(level);
      return `${range(plan.gears)} gears, links ${oneOf(plan.links)}, ask ${oneOf(plan.asks)}${plan.links.length > 1 ? ', and with more than 3 gears at least one link is not "mesh"' : ""}${plan.jams ? ". jammed is allowed" : ""}`;
    },
  }),
  recipe({
    kind: storyKind,
    schema: z.object({ title: text, events: z.array(text) }),
    rules: `The game is Story Scramble. Students put a mixed-up story in order. events: exactly 6 sentences in the right order, up to 120 characters each. Each event depends on the one before it, so only one order makes sense. The first 4 and the first 5 also make a story alone. No numbering, and no words such as first, then or finally.`,
    needs: (level) => ladder(storyKind, level),
    toSpec: withId,
    checks: ({ title, events }) => {
      const letters = mixed(["A", "B", "C", "D", "E", "F"]);
      const order = (places: number[]) => places.map((place) => letters[place]).join(", ");
      const listed = letters.map((letter, index) => ({ letter, event: events[index] })).sort((a, b) => a.letter.localeCompare(b.letter));
      const answer = order([0, 1, 2, 3, 4, 5]);
      return [
        {
          text: `${title}. ${listed.map(({ letter, event }) => `${letter}: ${event}`).join(" ")} Which order is the only one that makes sense?`,
          options: mixed([answer, order([1, 0, 2, 3, 4, 5]), order([0, 2, 1, 3, 4, 5]), order([0, 1, 3, 2, 4, 5]), order([0, 1, 2, 4, 3, 5]), order([0, 1, 2, 3, 5, 4])]),
          answer,
        },
      ];
    },
  }),
  recipe({
    kind: bridgeKind,
    schema: z.object({ clues: z.array(text), answer: text, wrong: z.array(text), joined: text }),
    rules: `The game is Bridge Word. One word joins onto the end of three others. clues: exactly 3 words in lower case. answer: the word that joins onto the end of all three. joined: the three joined words in the order of the clues, with a comma between them, such as "football, basketball, snowball". All three are real and common. wrong: exactly 3 words, none of which joins onto all three clues.`,
    needs: (level) => ladder(bridgeKind, level),
    toSpec: withId,
    checks: (spec) => asCheck(`${BRIDGE_PROMPT} ${spec.clues.join(", ")}`, spec),
  }),
  recipe({
    kind: analogyKind,
    schema: z.object({ terms: z.array(text), answer: text, wrong: z.array(text), hint: text, explanation: text }),
    rules: `The game is Analogy Matrix. The first term is to the second as the third is to the answer. terms: exactly 3 terms in Title Case, one to three words each. ${QUESTION}`,
    needs: (level) => ladder(analogyKind, level),
    toSpec: withId,
    checks: (spec) => asCheck(`${ANALOGY_PROMPT} ${describeAnalogy(spec)}`, spec),
  }),
  recipe({
    kind: inferenceKind,
    schema: z.object({ passage: text, ...question }),
    rules: `The game is Micro-Passage Inference. Students read a short passage and choose what follows from it. passage: 2 to 6 sentences, up to 600 characters. prompt: asks what must be true, what is best supported or what is implied. The answer follows from the passage alone. Wrong options go too far, mix things up or bring in something new. ${QUESTION}`,
    needs: (level) => ladder(inferenceKind, level),
    toSpec: withId,
    checks: (spec) => asCheck(`${spec.passage} ${spec.prompt}`, spec),
  }),
  recipe({
    kind: deductionKind,
    schema: z.object({ clues: z.array(text), ...question }),
    rules: `The game is Constraint Lab. Students reason from clues to the only answer that fits. clues: 2 to 7 short sentences. prompt: the question. Use orders, groups, schedules, if-then rules and what must be true. Solve it step by step before you write the answer, and make sure that only one answer fits. ${QUESTION}`,
    needs: (level) => ladder(deductionKind, level),
    toSpec: withId,
    checks: (spec) => asCheck(`${(spec.clues ?? []).join(" ")} ${spec.prompt}`, spec),
  }),
  recipe({
    kind: sureKind,
    schema: z.object({ ...question }),
    rules: `The game is Sure or Not. Students answer a question about the world and say how sure they are. prompt: one question with one answer that experts agree on and that does not change from year to year. Use science, nature, geography, history, language and numbers. ${QUESTION}`,
    needs: (level) => ladder(sureKind, level),
    toSpec: withId,
    checks: (spec) => asCheck(spec.prompt, spec),
  }),
];

export const recipeFor = (game: string) => RECIPES.find((entry) => entry.kind.id === game) ?? null;
