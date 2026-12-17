import { describe, expect, it } from "vitest";

import { ANALOGIES } from "@/games/analogies/bank";
import { BRIDGES } from "@/games/bridge-word/bank";
import { findGame, GAMES, gamesFor, gradesText, isOwnGame, missionFor, pickNextGame } from "@/games/catalog";
import { DEDUCTIONS } from "@/games/deduction/bank";
import { buildOrderingQuestion } from "@/games/deduction/puzzle";
import { buildErrandRun, ERRAND_WORDS } from "@/games/errand-runner/puzzle";
import { PASSAGES } from "@/games/inference/bank";
import { buildMachineRound, countTestsNeeded } from "@/games/mystery-machine/puzzle";
import { bandFor, deal, pickFresh, questionsIn } from "@/games/questions";
import { buildRobotRound, runRobot } from "@/games/robot-walk/puzzle";
import { buildSecretRound } from "@/games/secret-keeper/puzzle";
import { STORIES } from "@/games/story-scramble/bank";
import { scoreOrder, scrambleOrder, storyLength } from "@/games/story-scramble/puzzle";
import { FACTS } from "@/games/sure-or-not/bank";
import { scoreConfidence } from "@/games/sure-or-not/puzzle";
import { buildTruthRound } from "@/games/truth-tellers/puzzle";
import { blueJarChance, buildJarRun, JAR_TARGET } from "@/games/two-jars/puzzle";
import { startingLevel } from "@/lib/training/progression";
import { RECIPES } from "@/lib/ai/recipes";
import { SKILLS } from "@/lib/training/skills";
import { GRADES, type Session } from "@/lib/training/types";

const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const forEachLevel = (check: (level: number) => void, runs = 60) => {
  for (const level of LEVELS) for (let i = 0; i < runs; i += 1) check(level);
};
const expectOneAnswer = (options: string[], answer: string) => {
  expect(new Set(options).size).toBe(options.length);
  expect(options.filter((option) => option === answer)).toHaveLength(1);
};

describe("the catalogue", () => {
  it("has unique ids that the database accepts", () => {
    expect(new Set(GAMES.map((game) => game.id)).size).toBe(GAMES.length);
    for (const game of GAMES) expect(game.id).toMatch(/^[a-z0-9-]{2,40}$/);
  });

  it("covers every skill", () => {
    for (const skill of SKILLS) expect(GAMES.some((game) => game.skill === skill.id)).toBe(true);
  });

  it("gives every grade a game of its own, a mission, and every skill", () => {
    for (const grade of GRADES) {
      expect(GAMES.filter((game) => isOwnGame(game) && game.grades[0] === grade), `Grade ${grade}`).toHaveLength(1);
      expect(missionFor(grade), `Grade ${grade}`).not.toBeNull();
      for (const skill of SKILLS) expect(gamesFor(skill.id, grade).length, `Grade ${grade} ${skill.name}`).toBeGreaterThan(0);
    }
  });

  it("offers today's mission, and then the game made for that grade", () => {
    for (const grade of GRADES) {
      const mission = missionFor(grade)!;
      expect(pickNextGame([], grade)).toBe(mission);
      const played = { gameId: mission.id, finishedAt: new Date().toISOString() } as Session;
      expect(pickNextGame([played], grade)!.grades).toEqual([grade]);
    }
  });

  it("says which grades a game suits, and what its levels ask for", () => {
    expect(GAMES.filter((game) => ["word-soup", "gear-works"].includes(game.id)).map(gradesText)).toEqual(["Grade 2", "Grades 5 to 12"]);
    for (const { id, grades, levels } of GAMES) {
      expect([...grades].sort((a, b) => a - b), id).toEqual(grades);
      expect(levels[0], id).not.toBe(levels[1]);
    }
  });

  it("calls a game written by Claude only when Claude can write it", () => {
    const written = GAMES.filter((game) => game.content === "claude" && !game.mission).map((game) => game.id);
    expect(written.sort()).toEqual(RECIPES.map((recipe) => recipe.kind.id).sort());
    for (const { kind } of RECIPES) expect(findGame(kind.id)?.levels, kind.id).toEqual([kind.ladder[0], kind.ladder.at(-1)]);
  });

  it("opens every game", async () => {
    expect(pickNextGame([], 8)?.load).toBeDefined();
    for (const game of GAMES) {
      expect(game.load, game.id).toBeDefined();
      expect((await game.load!()).default, game.id).toBeTypeOf("function");
    }
  });
});

describe("question banks", () => {
  const banks = {
    bridges: BRIDGES,
    facts: FACTS,
    deductions: DEDUCTIONS,
    analogies: ANALOGIES,
    passages: PASSAGES,
  };

  it("have unique ids, four different options and enough for a game", () => {
    for (const [name, bank] of Object.entries(banks)) {
      const questions = Object.values(bank).flat();
      expect(new Set(questions.map((question) => question.id)).size, name).toBe(questions.length);
      for (const { id, answer, wrong } of questions) {
        expect(wrong, id).toHaveLength(3);
        expect(new Set([answer, ...wrong].map((option) => option.toLowerCase())).size, id).toBe(4);
      }
    }
    for (const band of ["middle", "high", "senior"] as const) {
      expect(BRIDGES[band].length).toBeGreaterThanOrEqual(5);
      expect(FACTS[band].length).toBeGreaterThanOrEqual(6);
      expect(DEDUCTIONS[band].length).toBeGreaterThanOrEqual(3);
      expect(ANALOGIES[band].length).toBeGreaterThanOrEqual(5);
      expect(PASSAGES[band].length).toBeGreaterThanOrEqual(4);
    }
  });

  it("join every bridge word onto all three clues", () => {
    for (const { clues, answer, joined } of Object.values(BRIDGES).flat()) {
      const words = joined.toLowerCase().split(", ");
      expect(words.map((word) => word.replaceAll(" ", ""))).toEqual(
        clues.map((clue) => `${clue}${answer}`.replaceAll(" ", "").toLowerCase()),
      );
    }
  });

  it("match the difficulty to the grade", () => {
    expect(([6, 8, 9, 10, 11, 12] as const).map((grade) => bandFor(startingLevel(grade)))).toEqual([
      "middle", "middle", "high", "high", "senior", "senior",
    ]);
  });

  it("show new questions first, then the ones seen longest ago", () => {
    const pool = ["a", "b", "c", "d"].map((id) => ({ id }));
    for (let i = 0; i < 20; i += 1) {
      expect(pickFresh(pool, ["a", "b"], 2).map(({ id }) => id).sort()).toEqual(["c", "d"]);
      expect(pickFresh(pool, ["a", "b", "c", "a"], 2).map(({ id }) => id)).toEqual(["d", "c"]);
    }
    expect(questionsIn([{ detail: { question: "a" } }, { detail: { tests: 2 } }, { detail: null }, {}])).toEqual(["a"]);
  });

  it("keep the right answer when options are shuffled", () => {
    const question = DEDUCTIONS.middle[0];
    expect(deal(question).options.sort()).toEqual([question.answer, ...question.wrong].sort());
  });
});

describe("Secret Keeper", () => {
  it("agrees with a separate reading of the story", () => {
    const placeIn = (step: string) => /(?:puts|moves) the \w+ (?:in|to) the ([\w ]+)\./.exec(step)?.[1];
    forEachLevel((level) => {
      const round = buildSecretRound(level);
      expectOneAnswer(round.options, round.answer);
      const person = /does (\w+) think/.exec(round.question)![1];
      let present = true;
      let location = "";
      let belief = "";
      for (const step of round.steps) {
        location = placeIn(step) ?? location;
        if (step === `${person} leaves the room.`) present = false;
        else if (step.startsWith(`${person} comes back`)) present = true;
        else if (step.startsWith(`${person} looks in`)) belief = location;
        else if (step.includes(`tricks ${person} `)) belief = /it is in the ([\w ]+)\./.exec(step)![1];
        else if (placeIn(step) && present) belief = location;
      }
      expect(round.answer).toBe(belief);
    }, 400);
  });
});

describe("Errand Runner", () => {
  it("hides every errand among sorting cards and never repeats a word", () => {
    const words = new Map(ERRAND_WORDS.map((entry) => [entry.word, entry]));
    forEachLevel((level) => {
      const { cards, errands, timeLimitMs } = buildErrandRun(level);
      expect(cards).toHaveLength(18);
      expect(new Set(cards.map((card) => card.word)).size).toBe(18);
      for (const card of cards) {
        const { category, big } = words.get(card.word)!;
        const errand = errands.findIndex((entry) => entry === category);
        expect(card.expected).toBe(errand >= 0 ? errand : big ? "big" : "small");
      }
      expect(cards.slice(0, 4).every((card) => typeof card.expected === "string")).toBe(true);
      expect(new Set(cards.map((card) => card.expected)).size).toBe(2 + errands.length);
      expect(timeLimitMs).toBeGreaterThan(2000);
    });
  });
});

describe("Truth Tellers", () => {
  it("has one answer that fits what everyone said", () => {
    forEachLevel((level) => {
      const { people, statements, options, answer, fact } = buildTruthRound(level);
      expectOneAnswer(options, answer);
      expect(options.length).toBeGreaterThanOrEqual(3);
      // Reads the statements again, so the wording is checked as well as the logic.
      const isTrue = (text: string, speaker: number, liars: boolean[]) => {
        const about = people.findIndex((person) => text.startsWith(`${person} `));
        if (text.endsWith("is a liar.") && about >= 0) return liars[about];
        if (text.endsWith("tells the truth.")) return !liars[about];
        if (text.endsWith("are the same type.")) return liars[about] === liars[speaker];
        return liars.filter(Boolean).length === Number(/^Exactly (\d) of us/.exec(text)![1]);
      };
      const wanted = fact ? (fact.includes("one person") ? 1 : 2) : null;
      const fits = Array.from({ length: 1 << people.length }, (_, mask) => people.map((__, i) => Boolean(mask & (1 << i))))
        .filter((liars) => wanted === null || liars.filter(Boolean).length === wanted)
        .filter((liars) => statements.every((text, speaker) => isTrue(text, speaker, liars) !== liars[speaker]));
      expect(fits).toHaveLength(1);
      const named = people.filter((person) => new RegExp(`\\b${person}\\b`).test(answer));
      expect(named).toEqual(people.filter((_, index) => fits[0][index]));
    });
  });
});

describe("Mystery Machine", () => {
  it("can always be settled within the test budget", () => {
    forEachLevel((level) => {
      const { rules, answer, switchCount, budget } = buildMachineRound(level);
      expectOneAnswer(rules.map((rule) => rule.text), answer.text);
      const needed = countTestsNeeded(rules, switchCount);
      expect(needed).toBeGreaterThan(0);
      expect(needed).toBeLessThanOrEqual(budget);
      expect(budget).toBeLessThan(10);
    });
  });
});

describe("Constraint Lab", () => {
  it("writes races with exactly one finishing order", () => {
    const permute = (items: string[]): string[][] =>
      items.length <= 1
        ? [items]
        : items.flatMap((item, i) => permute(items.filter((_, at) => at !== i)).map((rest) => [item, ...rest]));
    const fits = (clue: string, order: string[]) => {
      const [a, b] = order
        .filter((name) => clue.includes(name))
        .sort((x, y) => clue.indexOf(x) - clue.indexOf(y))
        .map((name) => order.indexOf(name));
      if (clue.endsWith("did not finish 1st.")) return a !== 0;
      if (clue.endsWith("did not finish last.")) return a !== order.length - 1;
      if (clue.includes("finished ahead of")) return a < b;
      if (clue.includes("finished immediately after")) return a - b === 1;
      if (clue.startsWith("Exactly one person finished between")) return Math.abs(a - b) === 2;
      throw new Error(`Unknown clue: ${clue}`);
    };
    forEachLevel((level) => {
      const question = buildOrderingQuestion(level);
      const order = /clue: (.+)\.$/.exec(question.explanation)![1].split(", ");
      const solutions = permute(order).filter((candidate) => question.clues!.every((clue) => fits(clue, candidate)));
      expect(solutions).toEqual([order]);
      const place = Number(/Who finished (\d)/.exec(question.prompt)![1]);
      expect(question.answer).toBe(order[place - 1]);
      expectOneAnswer(deal(question).options, question.answer);
    }, 12);
  });
});

describe("Two Jars", () => {
  it("rewards evidence over guessing", () => {
    expect(blueJarChance(0, 0, 0.8)).toBe(0.5);
    expect(blueJarChance(2, 0, 0.8)).toBeCloseTo(16 / 17);
    expect(blueJarChance(1, 3, 0.8)).toBeCloseTo(1 / 17);
    // Always deciding without drawing must not pass.
    expect(0.5 / JAR_TARGET).toBeLessThan(0.6);
  });

  it("gives a careful player enough draws nearly every time", () => {
    for (const level of LEVELS) {
      let reached = 0;
      const games = 3000;
      for (let i = 0; i < games; i += 1) {
        const game = buildJarRun(level);
        let left = game.budget;
        for (const round of game.rounds) {
          let lead = 0;
          let drawn = 0;
          const sure = () => blueJarChance(Math.abs(lead), 0, game.share) >= JAR_TARGET;
          while (left > 0 && !sure()) {
            lead += round.marbles[drawn] ? 1 : -1;
            drawn += 1;
            left -= 1;
          }
          if (sure()) reached += 1;
        }
      }
      expect(reached / (games * 6)).toBeGreaterThan(0.8);
    }
  });
});

describe("Sure or Not", () => {
  it("scores so that always guessing or always bluffing cannot pass", () => {
    const average = (confidence: number) =>
      0.25 * scoreConfidence(true, confidence) + 0.75 * scoreConfidence(false, confidence);
    expect(average(0.3)).toBeLessThan(0.6);
    expect(average(0.97)).toBeLessThan(average(0.3));
    expect(scoreConfidence(true, 0.97)).toBeGreaterThan(0.99);
  });
});

describe("Story Scramble", () => {
  it("has enough events for every level and never starts solved", () => {
    expect(new Set(STORIES.map((story) => story.id)).size).toBe(STORIES.length);
    for (const story of STORIES) expect(new Set(story.events).size).toBe(storyLength(10));
    forEachLevel((level) => expect(scoreOrder(scrambleOrder(storyLength(level)))).toBeLessThan(0.7));
    expect(scoreOrder([0, 1, 2, 3])).toBe(1);
    expect(scoreOrder([3, 2, 1, 0])).toBe(0);
  });
});

describe("Robot Walk", () => {
  it("runs turns, repeats and star checks", () => {
    const start = { x: 0, y: 2, heading: 1 };
    const path = runRobot(
      [
        { kind: "repeat", times: 2, body: [{ kind: "forward", steps: 1 }] },
        { kind: "star", side: "left" },
        { kind: "forward", steps: 2 },
      ],
      start,
      3,
      [8],
    );
    expect(path?.at(-1)).toEqual({ x: 2, y: 0, heading: 0 });
    expect(runRobot([{ kind: "forward", steps: 3 }], start, 3, [])).toBeNull();
  });

  it("stays on the floor and ends somewhere new at every level", () => {
    for (let level = 1; level <= 10; level += 1) {
      for (let i = 0; i < 60; i += 1) {
        const round = buildRobotRound(level);
        expect(runRobot(round.program, round.start, round.size, round.stars)).toEqual(round.path);
        expect(round.answer).not.toBe(round.start.y * round.size + round.start.x);
      }
    }
  });
});
