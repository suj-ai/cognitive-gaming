import { describe, expect, it } from "vitest";

import { balanceAnswer, balanceKind, balanceOptions, scaleText, type BalanceSpec } from "@/games/balance-lab/puzzle";
import { askCase, caseKind, noteText } from "@/games/case-notes/puzzle";
import { chainKind, chainOutcome, OUTCOMES } from "@/games/chain-reaction/puzzle";
import { SORTS, STATEMENTS } from "@/games/claim-sorter/bank";
import { BINS } from "@/games/claim-sorter/puzzle";
import { Supply, writtenBefore } from "@/games/climb/supply";
import { askData, dataKind, dataPlan } from "@/games/data-detective/puzzle";
import { STUDIES } from "@/games/evidence-board/bank";
import { FLAWS } from "@/games/flaw-finder/bank";
import { buildMachine, gearKind, gearPlan, solveGears, type GearSpec } from "@/games/gear-works/puzzle";
import { budgetOf, exactBaskets, marketKind } from "@/games/market-day/puzzle";
import { gardenKind, gardenPlan, isGiven, missingFlowers } from "@/games/mirror-garden/puzzle";
import { describe as name } from "@/games/mission/rules";
import { buildRow, patternKind, patternOptions } from "@/games/pattern-parade/puzzle";
import { bestPlan, foresightKind, isTricky } from "@/games/plan-ahead/puzzle";
import { askShelf, shelfKind } from "@/games/treasure-shelf/puzzle";
import { isSamePiece, twistKind, twistOptions } from "@/games/twist-match/puzzle";
import { clueText, whoKind } from "@/games/who-is-it/puzzle";
import { PALS } from "@/games/word-pals/bank";
import { WORDS } from "@/games/word-soup/bank";
import { soupKind, soupLetters, soupPlan } from "@/games/word-soup/puzzle";
import { RECIPES } from "@/lib/ai/recipes";
import { climbLevel, perfectClimb } from "@/lib/training/progression";
import type { Grade } from "@/lib/training/types";

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const options = { rng: Math.random, seen: [], grade: 6 as Grade };
const forEachLevel = (check: (level: number) => void, runs = 25) => {
  for (const level of LEVELS) for (let i = 0; i < runs; i += 1) check(level);
};

describe("every climbing game", () => {
  it.each(RECIPES.map((recipe) => [recipe.kind.id, recipe] as const))("%s has puzzles that fit every level", (_, { kind, needs }) => {
    expect(kind.ladder).toHaveLength(10);
    expect(new Set(kind.ladder).size).toBe(10);
    forEachLevel((level) => {
      const spec = kind.builtIn(level, options);
      expect(kind.fits(spec, level), `level ${level}: ${JSON.stringify(spec)}`).toBe(true);
      expect(kind.key(spec).length).toBeGreaterThan(0);
      expect(needs(level).length).toBeGreaterThan(5);
    });
  });

  it.each(RECIPES.map((recipe) => [recipe.kind.id, recipe.kind] as const))("%s does not repeat within a game", (_, kind) => {
    for (const start of [1, 4, 7, 10]) {
      const supply = new Supply(kind, 6, []);
      const keys = perfectClimb(start, kind.rounds).map((level) => supply.take(level).key);
      expect(new Set(keys).size, keys.join(" | ")).toBe(keys.length);
    }
  });
});

describe("climbing", () => {
  it("goes up after two right in a row and down after two wrong", () => {
    expect(climbLevel(4, 4, [true])).toBeNull();
    expect(climbLevel(4, 4, [true, true])).toBe(5);
    expect(climbLevel(4, 4, [true, false, true])).toBeNull();
    expect(climbLevel(4, 4, [true, false, false])).toBe(3);
  });

  it("stays within what one game may move, and between 1 and 10", () => {
    expect(climbLevel(7, 4, [true, true])).toBeNull();
    expect(climbLevel(1, 1, [false, false])).toBeNull();
    expect(climbLevel(10, 9, [true, true])).toBeNull();
    expect(perfectClimb(3, 8)).toEqual([3, 3, 4, 4, 5, 5, 6, 6]);
    expect(perfectClimb(10, 6)).toEqual([10, 10, 10, 10, 10, 10]);
  });
});

describe("the supply of puzzles", () => {
  const word = (text: string) => ({ title: "T", clue: "A clue that is long enough.", word: text });

  it("hands out what Claude wrote first, at the right level, then built-in ones", () => {
    const supply = new Supply(soupKind, 2, []);
    supply.add([{ level: 3, spec: word("lamp") }, { level: 1, spec: word("pan") }]);
    expect(supply.take(1)).toMatchObject({ source: "ai", key: "ai:pan", spec: { word: "pan" } });
    expect(supply.take(1).source).toBe("built-in");
    expect(supply.take(3)).toMatchObject({ source: "ai", spec: { word: "lamp" } });
  });

  it("drops puzzles that break a rule or came before", () => {
    const supply = new Supply(soupKind, 2, ["ai:pan"]);
    supply.add([{ level: 1, spec: word("pan") }, { level: 1, spec: word("lamp") }, { level: 1, spec: { ...word("mud"), clue: "It is mud, of course." } }]);
    expect(supply.ready(1)).toBe(0);
    expect(supply.take(1).source).toBe("built-in");
  });

  it("tells Claude what it wrote before, and nothing else", () => {
    expect(writtenBefore(["ai:pan", "story-kite", "ai:pan", "ai:mud"])).toEqual(["pan", "mud"]);
  });
});

describe("Gear Works", () => {
  it("follows simple links", () => {
    const mesh = (from: number, to: number) => ({ from, to, kind: "mesh" as const });
    expect(solveGears(3, [mesh(0, 1), mesh(1, 2)], 1)).toEqual([1, -1, 1]);
    expect(solveGears(2, [{ from: 0, to: 1, kind: "belt" }], 1)).toEqual([1, 1]);
    expect(solveGears(2, [{ from: 0, to: 1, kind: "crossed" }], 1)).toEqual([1, -1]);
    expect(solveGears(3, [mesh(0, 1), mesh(1, 2), mesh(0, 2)], 1)).toBeNull();
  });

  it("asks about direction alone only at the start", () => {
    for (const level of LEVELS) expect(gearPlan(level).asks.includes("direction")).toBe(level <= 2);
  });

  it("counts turns by hand the same way", () => {
    const base: GearSpec = { title: "T", story: "S", teeth: [24, 10, 12], links: ["mesh", "mesh"], jammed: false, firstTurns: "clockwise", turns: 3, ask: "turns" };
    expect(buildMachine(base)?.answer).toBe("6");
    expect(buildMachine({ ...base, ask: "both", links: ["mesh", "belt"] })?.answer).toBe("6 turns anticlockwise");
    expect(buildMachine({ ...base, ask: "reverse", teeth: [12, 10, 24], firstTurns: "anticlockwise" })?.answer).toBe("6 turns anticlockwise");
    expect(buildMachine({ ...base, ask: "both", jammed: true })?.answer).toBe("Nothing moves");
    expect(buildMachine({ ...base, turns: 1, teeth: [10, 12, 24] })).toBeNull();
  });

  it("has one answer, and draws only linked gears touching", () => {
    let jams = 0;
    forEachLevel((level) => {
      const { gears, links, options: shown, answer, directions } = buildMachine(gearKind.builtIn(level, options))!;
      expect(new Set(shown).size).toBe(shown.length);
      expect(shown).toContain(answer);
      if (!directions) {
        jams += 1;
        expect(answer).toBe("Nothing moves");
      }
      for (let a = 0; a < gears.length; a += 1) {
        for (let b = a + 1; b < gears.length; b += 1) {
          const space = Math.hypot(gears[a].x - gears[b].x, gears[a].y - gears[b].y) - gears[a].radius - gears[b].radius;
          const link = links.find((entry) => entry.from === a && entry.to === b);
          if (link?.kind === "mesh") expect(Math.abs(space)).toBeLessThan(0.01);
          else expect(space).toBeGreaterThan(5);
        }
      }
    }, 60);
    expect(jams).toBeGreaterThan(0);
  });
});

describe("games for young students", () => {
  it("Pattern Parade has the answer once among its options", () => {
    forEachLevel((level) => {
      const spec = patternKind.builtIn(level, options);
      const { row, gap, answer } = buildRow(spec, level);
      const shown = patternOptions(spec, level).map(name);
      expect(new Set(shown).size).toBe(4);
      expect(shown.filter((option) => option === name(answer))).toHaveLength(1);
      expect(name(row[gap])).toBe(name(answer));
      // The rule has to show before the gap, or nobody could know it.
      if (spec.rule === "repeat") expect(gap).toBeGreaterThanOrEqual(spec.unit.length);
    });
  });

  it("Treasure Shelf asks about something that really changed", () => {
    forEachLevel((level) => {
      const spec = shelfKind.builtIn(level, options);
      const { ask, after, options: shown, answer, at } = askShelf(spec, level);
      const before = spec.items.map(name);
      expect(new Set(shown.map(name)).size).toBe(shown.length);
      expect(before.includes(name(answer))).toBe(ask !== "new");
      if (ask === "gone") {
        expect(after.map(name)).not.toContain(name(answer));
        expect(shown.filter((item) => before.includes(name(item)))).toHaveLength(1);
      }
      if (ask === "new") expect(shown.filter((item) => !before.includes(name(item)))).toHaveLength(1);
      if (ask === "place") expect(name(spec.items[at])).toBe(name(answer));
    });
  });

  it("Twist and Match has one piece that is the same", () => {
    forEachLevel((level) => {
      const spec = twistKind.builtIn(level, options);
      const { options: shown, answer } = twistOptions(spec, level);
      expect(shown.map((piece) => isSamePiece(spec.cells, piece))).toEqual(shown.map((_, index) => index === answer));
    });
  });

  it("Who Is It? leaves one suspect when the clues are read as words", () => {
    forEachLevel((level) => {
      const { suspects, clues } = whoKind.builtIn(level, options);
      const left = suspects.filter((item) =>
        clues.map(clueText).every((text) => {
          const words = name(item).split(" ");
          if (item.pattern === "plain") words.push("plain");
          const values = text.replace(/^It is (not )?|\.$/g, "").split(" or ").map((value) => value.replace("a ", ""));
          return values.some((value) => words.includes(value)) !== text.startsWith("It is not");
        }),
      );
      expect(left).toHaveLength(1);
    });
  });

  it("Word Soup can always be spelled, and never starts solved", () => {
    expect(new Set(WORDS.map((entry) => entry.word)).size).toBe(WORDS.length);
    forEachLevel((level) => {
      const spec = soupKind.builtIn(level, options);
      const letters = soupLetters(spec, level);
      expect(letters).toHaveLength(spec.word.length + soupPlan(level).extra);
      const left = [...letters];
      for (const letter of spec.word) {
        expect(left).toContain(letter);
        left.splice(left.indexOf(letter), 1);
      }
      expect(letters.join("").startsWith(spec.word)).toBe(false);
    });
  });

  it("Word Pals has enough questions for each level", () => {
    expect(PALS).toHaveLength(10);
    for (const questions of PALS) {
      expect(questions.length).toBeGreaterThanOrEqual(5);
      for (const { answer, wrong, explanation } of questions) {
        expect(new Set([answer, ...wrong]).size).toBe(4);
        expect(explanation.length).toBeGreaterThan(5);
      }
    }
  });

  it("Market Day can be paid exactly, with no shortcut", () => {
    forEachLevel((level) => {
      const spec = marketKind.builtIn(level, options);
      const baskets = exactBaskets(spec);
      expect(baskets.length).toBeGreaterThanOrEqual(1);
      expect(baskets.length).toBeLessThanOrEqual(3);
      for (const basket of baskets) expect(basket.reduce((sum, item) => sum + spec.items.find((entry) => entry.name === item)!.price, 0)).toBe(budgetOf(spec));
    });
  });

  it("Mirror Garden plants only the empty part", () => {
    forEachLevel((level) => {
      const spec = gardenKind.builtIn(level, options);
      const { size, mirror } = gardenPlan(level);
      const missing = missingFlowers(spec, level);
      expect(missing.size).toBe(spec.flowers.length * (mirror === "both" ? 3 : 1));
      for (const spot of missing.keys()) {
        const [row, col] = spot.split(",").map(Number);
        expect(isGiven({ row, col }, size, mirror)).toBe(false);
        expect(Math.min(row, col)).toBeGreaterThanOrEqual(0);
        expect(Math.max(row, col)).toBeLessThan(size);
      }
    });
  });
});

describe("games for older students", () => {
  it("Case Notes answers from the notes", () => {
    forEachLevel((level) => {
      const spec = caseKind.builtIn(level, options);
      const { options: shown, answer, explanation } = askCase(spec, level);
      expect(new Set(shown).size).toBe(shown.length);
      expect(shown).toContain(answer);
      expect(explanation).toContain(answer);
      expect(spec.notes.map(noteText).some((line) => explanation.includes(line))).toBe(true);
    });
  });

  it("Balance Lab has one weight that fits the scales as they are written", () => {
    /** Tries every set of weights against the text of the scales. */
    const solutions = ({ weights, scales, ask }: BalanceSpec) => {
      const kinds = weights.map((entry) => entry.shape);
      const found = new Set<number>();
      const limit = 40;
      const attempt = (values: number[]) => {
        if (values.length < kinds.length) {
          for (let value = 1; value <= limit; value += 1) attempt([...values, value]);
          return;
        }
        const weight = (side: string) => side.split(" + ").reduce((sum, part) => sum + (part.endsWith(" kg") ? Number(part.slice(0, -3)) : values[kinds.indexOf(part as never)]), 0);
        if (scales.map(scaleText).every((line) => weight(line.split(" = ")[0]) === weight(line.split(" = ")[1]))) found.add(values[kinds.indexOf(ask)]);
      };
      attempt([]);
      return [...found];
    };
    for (const level of LEVELS) {
      const spec = balanceKind.builtIn(level, options);
      expect(solutions(spec)).toEqual([balanceAnswer(spec)]);
      expect(balanceOptions(spec)).toContain(String(balanceAnswer(spec)));
      expect(balanceOptions(spec)).toHaveLength(4);
    }
  });

  it("Claim Sorter has every bin in every set", () => {
    for (const tier of ["part", "strength"] as const) {
      for (const set of SORTS[tier]) expect(new Set(set.items.map((item) => item.bin))).toEqual(new Set(BINS[tier]));
    }
    expect(new Set(STATEMENTS.map((item) => item.text)).size).toBe(20);
  });

  it("Data Detective shows one true statement", () => {
    forEachLevel((level) => {
      const spec = dataKind.builtIn(level, options);
      const question = askData(spec, level)!;
      expect(new Set(question.options).size).toBe(4);
      const values = spec.rows.map((row) => row.value);
      const total = values.reduce((sum, value) => sum + value, 0);
      // Works the simple ones out again from the words.
      for (const text of question.options) {
        const mean = /^The mean is ([\d.]+) /.exec(text);
        if (mean) expect(Number(mean[1]) === Math.round((total / values.length) * 10) / 10).toBe(text === question.answer);
        const sum = /^There are ([\d.]+) /.exec(text);
        if (sum) expect(Number(sum[1]) === total).toBe(text === question.answer);
        const part = /^(.+) makes up ([\d.]+)% /.exec(text);
        if (part) expect(Math.abs((spec.rows.find((row) => row.label === part[1])!.value / total) * 100 - Number(part[2])) < 0.06).toBe(text === question.answer);
        const change = /^From (.+) to (.+), .+ (rose|fell) by ([\d.]+)%/.exec(text);
        if (change) {
          const [from, to] = [change[1], change[2]].map((label) => spec.rows.find((row) => row.label === label)!.value);
          expect(Math.abs(((to - from) / from) * 100 - (change[3] === "rose" ? 1 : -1) * Number(change[4])) < 0.06).toBe(text === question.answer);
        }
      }
      expect(dataPlan(level).rows).toBe(values.length);
    });
  });

  it("Chain Reaction agrees with nudging the system", () => {
    const seen = new Set<string>();
    forEachLevel((level) => {
      const spec = chainKind.builtIn(level, options);
      // Follows every path by hand and collects where the push can lead.
      const ends = new Set<number>();
      const follow = (at: number, sign: number) => {
        if (at === spec.ask) ends.add(sign);
        else for (const link of spec.links) if (link.from === at) follow(link.to, link.effect === "same" ? sign : -sign);
      };
      follow(spec.push.thing, spec.push.way === "up" ? 1 : -1);
      const expected = ends.size === 0 ? OUTCOMES[2] : ends.size === 2 ? OUTCOMES[3] : ends.has(1) ? OUTCOMES[0] : OUTCOMES[1];
      expect(chainOutcome(spec)).toBe(expected);
      seen.add(expected);
    }, 40);
    expect(seen.size).toBe(4);
  });

  it("Plan Ahead has one best plan, and not always the flashy one", () => {
    let tricky = 0;
    let total = 0;
    forEachLevel((level) => {
      const spec = foresightKind.builtIn(level, options);
      const worth = spec.plans.map((plan) =>
        plan.outcomes.reduce((sum, { chance, gain }) => sum + (spec.ask === "average" ? chance * gain : gain >= spec.target ? chance : 0), 0),
      );
      expect(spec.plans[worth.indexOf(Math.max(...worth))]).toBe(bestPlan(spec));
      expect(worth.filter((value) => value === Math.max(...worth))).toHaveLength(1);
      if (level >= 3) {
        total += 1;
        if (isTricky(spec)) tricky += 1;
      }
    });
    expect(tricky / total).toBeGreaterThan(0.4);
    expect(tricky / total).toBeLessThan(0.97);
  });

  it("Flaw Finder and Evidence Board have sound banks", () => {
    for (const question of [...FLAWS.flat(), ...STUDIES.flat()]) {
      expect(question.wrong, question.id).toHaveLength(3);
      expect(new Set([question.answer, ...question.wrong]).size, question.id).toBe(4);
    }
    const ids = [...FLAWS.flat(), ...STUDIES.flat()].map((question) => question.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
