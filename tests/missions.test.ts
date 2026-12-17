import { describe, expect, it } from "vitest";

import { missionFor, pickNextGame, gamesFor, GAMES } from "@/games/catalog";
import { isGrabbing, nextFrame, readHand, type HandFrame, type Point } from "@/games/hand/gesture";
import { answer, coachLevel, finishMission, startMission, waveStats, type Answer } from "@/games/mission/engine";
import {
  buildDeck,
  builtInRule,
  builtInWave,
  echoBack,
  echoes,
  isPlayable,
  ROUNDS,
  ruleText,
  timeAllowed,
  WAVES,
  type MissionKind,
  type Rule,
  type Stimulus,
} from "@/games/mission/rules";
import { tidy, toWave } from "@/lib/ai/schemas";
import { compare, latestAndUsual, measure, median, variedMore } from "@/lib/training/metrics";
import { adaptLevel, missionStart, MISSION_RANGE, toSession, type Round } from "@/lib/training/progression";
import { GRADES, type Grade, type Metrics, type Session, type Trial } from "@/lib/training/types";
import { builtInInsight } from "@/staff/insight";

const KINDS: MissionKind[] = ["dock", "signal", "echo"];
const LEVELS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

/** The same numbers every run, so a failure can be repeated. */
function seeded(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Works out the right answer from the instruction alone, without looking at `target`. */
function solve(rule: Rule, level: number, deck: Stimulus[], index: number): { target: boolean; dock: number | null } {
  const { item } = deck[index];
  if (rule.kind === "dock") {
    if (item[rule.leave.feature] === rule.leave.value) return { target: false, dock: null };
    return { target: true, dock: rule.docks.indexOf(item[rule.sortBy]) };
  }
  if (rule.kind === "signal") {
    const fits = (["shape", "color", "pattern"] as const).every((feature) => rule[feature] === null || rule[feature] === item[feature]);
    return { target: fits, dock: null };
  }
  const before = deck[index - echoBack(level)];
  return { target: before !== undefined && echoes(rule, item, before.item), dock: null };
}

describe("mission rules", () => {
  it("build fair waves at every level", () => {
    const rng = seeded(1);
    for (const kind of KINDS) {
      for (const level of LEVELS) {
        for (let run = 0; run < 80; run += 1) {
          const rule = builtInRule(kind, level, rng);
          expect(isPlayable(rule, level), `${kind} ${level}`).toBe(true);
          const deck = buildDeck(rule, level, rng);
          const scored = deck.filter((stimulus) => !stimulus.lead);
          expect(scored).toHaveLength(ROUNDS);
          expect(deck.filter((stimulus) => stimulus.lead)).toHaveLength(kind === "echo" ? echoBack(level) : 0);
          // Enough of both to measure catching and holding back.
          expect(scored.filter((stimulus) => stimulus.target).length).toBeGreaterThanOrEqual(5);
          expect(scored.filter((stimulus) => !stimulus.target).length).toBeGreaterThanOrEqual(2);
          deck.forEach((stimulus, index) => {
            expect(solve(rule, level, deck, index), `${ruleText(rule, level)} ${JSON.stringify(stimulus)}`).toEqual({
              target: stimulus.target,
              dock: stimulus.dock,
            });
          });
        }
      }
    }
  });

  it("refuse rules that cannot be played", () => {
    const leave = { feature: "pattern", value: "striped" } as const;
    const dock = (change: object): Rule => ({ kind: "dock", sortBy: "shape", docks: ["star", "circle"], leave, ...change }) as Rule;
    expect(isPlayable(dock({}), 1)).toBe(true);
    expect(isPlayable(dock({}), 5)).toBe(false); // level 5 needs three docks
    expect(isPlayable(dock({ docks: ["star", "star"] }), 1)).toBe(false);
    expect(isPlayable(dock({ docks: ["star", "orange"] }), 1)).toBe(false);
    expect(isPlayable(dock({ leave: { feature: "shape", value: "star" } }), 1)).toBe(false);
    expect(isPlayable(dock({ leave: { feature: "color", value: "striped" } }), 1)).toBe(false);
    expect(isPlayable({ kind: "signal", shape: null, color: null, pattern: null }, 5)).toBe(false);
    expect(isPlayable({ kind: "signal", shape: "star", color: "teal", pattern: null }, 3)).toBe(false);
    expect(isPlayable({ kind: "echo", match: "both" }, 7)).toBe(false);
    expect(isPlayable({ kind: "echo", match: "both" }, 8)).toBe(true);
  });

  it("get faster with the level and the grade, and give a hand more time", () => {
    for (const kind of KINDS) {
      for (const level of LEVELS.slice(1)) {
        expect(timeAllowed(kind, level, 6, "tap")).toBeLessThan(timeAllowed(kind, level - 1, 6, "tap"));
      }
      expect(timeAllowed(kind, 10, 12, "tap")).toBeGreaterThan(800);
    }
    expect(timeAllowed("dock", 3, 8, "tap")).toBeLessThan(timeAllowed("dock", 3, 6, "tap"));
    expect(timeAllowed("dock", 3, 1, "tap")).toBeGreaterThan(timeAllowed("dock", 3, 5, "tap"));
    expect(timeAllowed("dock", 3, 6, "hand")).toBeGreaterThan(timeAllowed("dock", 3, 6, "tap"));
  });

  it("have a story for every wave", () => {
    for (const kind of KINDS) {
      for (let wave = 0; wave < WAVES; wave += 1) {
        const built = builtInWave(kind, wave, 4, 1, seeded(wave));
        expect(built.title && built.story && built.hint).toBeTruthy();
      }
    }
  });
});

describe("one mission for each stage", () => {
  it("gives every grade exactly one, and it comes first", () => {
    const expected: Record<Grade, string> = { 1: "shape-dock", 2: "shape-dock", 3: "shape-dock", 4: "shape-dock", 5: "shape-dock", 6: "shape-dock", 7: "shape-dock", 8: "shape-dock", 9: "signal-switch", 10: "signal-switch", 11: "echo-lab", 12: "echo-lab" };
    for (const grade of GRADES) {
      const mine = GAMES.filter((game) => game.mission && game.grades.includes(grade));
      expect(mine.map((game) => game.id)).toEqual([expected[grade]]);
      expect(missionFor(grade)?.id).toBe(expected[grade]);
      expect(pickNextGame([], grade)?.id).toBe(expected[grade]);
    }
    expect(gamesFor("focus", 12).some((game) => game.mission)).toBe(false);
  });
});

const right = (pace = 0.3): Round => ({ target: true, correct: true, responded: true, pace });
const missed: Round = { target: true, correct: false, responded: false, pace: null };
const fooled: Round = { target: false, correct: false, responded: true, pace: 0.2 };
const left: Round = { target: false, correct: true, responded: false, pace: null };

describe("live difficulty", () => {
  it("goes up after five quick right answers, and waits when they are slow", () => {
    expect(adaptLevel(3, 3, [right(), right(), right(), left, right()])).toEqual({ level: 4, reason: "fast-accurate" });
    expect(adaptLevel(3, 3, [right(), right(), right(), right()])).toBeNull();
    expect(adaptLevel(3, 3, Array(5).fill(right(0.9)))).toBeNull();
    expect(adaptLevel(3, 3, [right(), right(), missed, right(), right()])).toBeNull();
  });

  it("goes down after three wrong in a row or three in five, and says why", () => {
    expect(adaptLevel(3, 3, [missed, missed, missed])).toEqual({ level: 2, reason: "too-slow" });
    expect(adaptLevel(3, 3, [fooled, right(), fooled, right(), fooled])).toEqual({ level: 2, reason: "impulsive" });
    const wrongDock: Round = { target: true, correct: false, responded: true, pace: 0.5 };
    expect(adaptLevel(3, 3, [wrongDock, wrongDock, wrongDock])).toEqual({ level: 2, reason: "mistakes" });
  });

  it("stays within three levels of the start, and within 1 to 10", () => {
    expect(adaptLevel(6, 3, Array(5).fill(right()))).toBeNull();
    expect(adaptLevel(10, 9, Array(5).fill(right()))).toBeNull();
    expect(adaptLevel(1, 1, [missed, missed, missed])).toBeNull();
    expect(coachLevel(startMission(10), 1).level).toBe(10);
    const up = coachLevel(startMission(4), 1);
    expect(up.level).toBe(5);
    expect(up.path.at(-1)?.reason).toBe("coach");
  });
});

/** Plays a whole mission. Skill is the level at which the player starts to fail. */
function simulate(kind: MissionKind, start: number, skill: number, seed: number) {
  const rng = seeded(seed);
  let mission = startMission(start);
  for (let waveIndex = 0; waveIndex < WAVES; waveIndex += 1) {
    const wave = builtInWave(kind, waveIndex, mission.level, 0, rng);
    for (const stimulus of buildDeck(wave.rule, mission.level, rng)) {
      if (stimulus.lead) continue;
      const allowedMs = timeAllowed(kind, mission.level, 8, "tap");
      const knows = rng() < 1 / (1 + Math.exp(1.6 * (mission.level - skill - 0.5)));
      const good: Answer["choice"] = stimulus.target ? (stimulus.dock ?? "catch") : null;
      const bad: Answer["choice"] = stimulus.target ? null : stimulus.dock === null && kind !== "dock" ? "catch" : 0;
      const ms = allowedMs * (knows ? 0.35 + rng() * 0.2 : 0.7);
      mission = answer(mission, { wave, waveIndex, stimulus, allowedMs, reply: { choice: knows ? good : bad, ms, input: "tap" } }).mission;
    }
  }
  return mission;
}

describe("a whole mission", () => {
  it("finds the level that suits the player", () => {
    for (const kind of KINDS) {
      const endOf = (skill: number) => {
        const ends = Array.from({ length: 60 }, (_, seed) => simulate(kind, 4, skill, seed + 1).level);
        return ends.reduce((sum, level) => sum + level, 0) / ends.length;
      };
      const [weak, middling, strong] = [endOf(1), endOf(4), endOf(9)];
      expect(weak, kind).toBeLessThan(2.5);
      expect(strong, kind).toBeGreaterThan(6);
      expect(middling, kind).toBeGreaterThan(weak + 1);
      expect(middling, kind).toBeLessThan(strong - 1);
    }
  });

  it("saves a result the database accepts", () => {
    for (const kind of KINDS) {
      for (const skill of [0, 4, 11]) {
        const mission = simulate(kind, 4, skill, 7);
        const result = finishMission(mission);
        expect(result.trials).toHaveLength(WAVES * ROUNDS);
        const session = toSession({ id: "x", gameId: "shape-dock", skill: "focus", level: 9, startedAt: "", finishedAt: "", result });
        // The level comes from the path, not from what the menu showed.
        expect(session.level).toBe(4);
        expect(session.nextLevel).toBe(mission.level);
        expect(Math.abs(session.nextLevel - session.level)).toBeLessThanOrEqual(MISSION_RANGE);
        expect(session.xp).toBeLessThanOrEqual(300);
        expect(session.summary.length).toBeLessThanOrEqual(300);
        expect(JSON.stringify(session.metrics).length).toBeLessThan(2000);
        expect(JSON.stringify(session.path).length).toBeLessThan(4000);
      }
    }
  });

  it("counts each kind of mistake in a wave", () => {
    const wave = builtInWave("dock", 0, 1, 0, seeded(3));
    const deck = buildDeck(wave.rule, 1, seeded(3));
    const target = deck.find((stimulus) => stimulus.target)!;
    const decoy = deck.find((stimulus) => !stimulus.target)!;
    let mission = startMission(1);
    const play = (stimulus: Stimulus, choice: Answer["choice"]) => {
      mission = answer(mission, { wave, waveIndex: 0, stimulus, allowedMs: 4000, reply: { choice, ms: 1000, input: "drag" } }).mission;
    };
    play(target, target.dock);
    play(target, null);
    play(target, target.dock === 0 ? 1 : 0);
    play(decoy, 0);
    play(decoy, null);
    expect(waveStats(mission, 0)).toEqual({ total: 5, right: 2, missedTargets: 1, caughtDecoys: 1, wrongChoices: 1, averageMs: 1000 });
  });
});

const trial = (target: boolean, correct: boolean, responseMs: number | null, level = 3): Trial => ({
  prompt: "p",
  answer: "a",
  expected: "e",
  correct,
  responseMs,
  detail: { target, level, input: responseMs === null ? null : "drag" },
});

describe("metrics", () => {
  it("measure what they say", () => {
    const steady = measure([...Array(8).fill(trial(true, true, 1000)), trial(true, false, null), trial(true, false, null), ...Array(3).fill(trial(false, true, null)), trial(false, false, 400)]);
    expect(steady.processingSpeedMs).toBe(1000);
    expect(steady.rtVariability).toBe(0);
    expect(steady.impulseControl).toBe(75);
    expect(steady.selectiveAttention).toBe(55); // 80% caught, less 25% of decoys
    expect(steady.input).toBe("drag");
    expect(steady.levels).toEqual([{ level: 3, right: 11, total: 14 }]);

    const uneven = measure([600, 1400, 600, 1400, 600, 1400, 600, 1400].map((ms) => trial(true, true, ms)));
    expect(uneven.rtVariability).toBe(0.4);
  });

  it("say nothing when there is too little to go on", () => {
    expect(measure(Array(7).fill(trial(true, true, 900))).rtVariability).toBeNull();
    const nothing = measure([trial(true, false, null), trial(false, true, null)]);
    expect(nothing.processingSpeedMs).toBeNull();
    expect(nothing.selectiveAttention).toBe(0);
  });

  it("count a climb as endurance, not as fading", () => {
    const good = Array(4).fill(trial(true, true, 900, 3));
    const half = (level: number) => [trial(true, true, 900, level), trial(true, false, null, level), trial(true, true, 900, level), trial(true, false, null, level)];
    expect(measure([...good, ...good, ...half(3)]).endurance).toBe(50);
    expect(measure([...good, ...good, ...half(6)]).endurance).toBe(65);
    expect(measure([...good, ...good, ...good]).endurance).toBe(100);
  });

  it("take the middle value", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });
});

const DAY = 86_400_000;
const NOW = Date.parse("2026-12-17T10:00:00Z");
const session = (daysAgo: number, change: Partial<Session> = {}, metrics: Partial<Metrics> = {}): Session => ({
  id: String(daysAgo),
  gameId: "shape-dock",
  skill: "focus",
  level: 4,
  nextLevel: 4,
  score: 1,
  accuracy: 80,
  avgResponseMs: 1,
  bestStreak: 1,
  xp: 1,
  summary: "",
  startedAt: "",
  finishedAt: new Date(NOW - daysAgo * DAY).toISOString(),
  metrics: { processingSpeedMs: 1000, rtVariability: 0.2, selectiveAttention: 70, impulseControl: 80, endurance: 90, input: "drag", levels: [], ...metrics },
  ...change,
});

describe("where a mission starts", () => {
  it("follows earlier results", () => {
    expect(missionStart(8, [], NOW)).toEqual({ level: 3, because: "new" });
    expect(missionStart(8, [session(1)], NOW)).toEqual({ level: 4, because: "steady" });
    expect(missionStart(8, [session(1, { nextLevel: 6 })], NOW)).toEqual({ level: 6, because: "rising" });
    expect(missionStart(8, [session(1, { accuracy: 50 }), session(2, { accuracy: 55 })], NOW)).toEqual({ level: 3, because: "struggled" });
    expect(missionStart(8, [session(30)], NOW)).toEqual({ level: 3, because: "long-break" });
    expect(missionStart(8, [session(30, { level: 1, nextLevel: 1 })], NOW).level).toBe(1);
  });
});

describe("what comes next", () => {
  it("is the mission once a day, then something else", () => {
    expect(pickNextGame([session(2)], 8, NOW)?.id).toBe("shape-dock");
    expect(pickNextGame([session(0.1)], 8, NOW)?.id).not.toBe("shape-dock");
  });
});

describe("comparing a student with themselves", () => {
  it("does not read anything into small differences", () => {
    expect(compare([session(0, { accuracy: 79 }), session(1)], "accuracy")).toBe("same");
    expect(compare([session(0, { accuracy: 60 }), session(1)], "accuracy")).toBe("lower");
    expect(compare([session(0, {}, { processingSpeedMs: 1080 }), session(1)], "processingSpeedMs")).toBe("same");
    expect(compare([session(0, {}, { processingSpeedMs: 1400 }), session(1)], "processingSpeedMs")).toBe("higher");
    expect(compare([session(0)], "accuracy")).toBeNull();
  });

  it("compares times only when played the same way", () => {
    const sessions = [session(0, {}, { processingSpeedMs: 900 }), session(1, {}, { input: "hand", processingSpeedMs: 3000 }), session(2)];
    expect(latestAndUsual(sessions, "processingSpeedMs")).toEqual({ latest: 900, usual: 1000 });
    expect(latestAndUsual([sessions[0], sessions[1]], "processingSpeedMs").usual).toBeNull();
    expect(latestAndUsual(sessions, "accuracy")).toEqual({ latest: 80, usual: 80 });
  });

  it("notices uneven attention against their own usual, not a fixed limit", () => {
    expect(variedMore([session(0, {}, { rtVariability: 0.34 }), session(1), session(2)])).toBe(true);
    expect(variedMore([session(0, {}, { rtVariability: 0.34 }), session(1, {}, { rtVariability: 0.33 })])).toBe(false);
    expect(variedMore([session(0, {}, { rtVariability: 0.5 })])).toBe(false);
  });

  it("writes a summary without AI that never names a condition", () => {
    const insight = builtInInsight([session(0, {}, { impulseControl: 50, endurance: 60, rtVariability: 0.4 }), session(1), session(2)]);
    expect(insight.watch).toHaveLength(3);
    expect(insight.strategies.length).toBeGreaterThan(0);
    expect(JSON.stringify(insight)).not.toMatch(/adhd|anxi|disorder|diagnos|risk/i);
    expect(builtInInsight([session(0)]).summary).toContain("too early");
  });
});

// ---------------------------------------------------------------- hands

/** A made-up hand, upright, with fingers stretched out by `reach` palm lengths. */
function makeHand({ x = 0.5, y = 0.5, reach, pinch = 1 }: { x?: number; y?: number; reach: number; pinch?: number }): Point[] {
  const palm = 0.2;
  const points: Point[] = Array.from({ length: 21 }, () => ({ x, y }));
  points[0] = { x, y: y + palm };
  points[9] = { x, y };
  for (const tip of [8, 12, 16, 20]) points[tip] = { x, y: y + palm - reach * palm };
  points[4] = { x: x + pinch * palm, y: points[8].y };
  return points;
}

describe("hand control", () => {
  it("grabs with a fist or a pinch, and lets go with an open hand", () => {
    expect(isGrabbing(readHand(makeHand({ reach: 1.9 })), false)).toBe(false);
    expect(isGrabbing(readHand(makeHand({ reach: 0.9 })), false)).toBe(true);
    expect(isGrabbing(readHand(makeHand({ reach: 1.8, pinch: 0.1 })), false)).toBe(true);
    expect(isGrabbing(readHand(makeHand({ reach: 1.9 })), true)).toBe(false);
  });

  it("keeps hold through a shaky reading, and does not grab by accident", () => {
    const between = readHand(makeHand({ reach: 1.4 }));
    expect(isGrabbing(between, true)).toBe(true);
    expect(isGrabbing(between, false)).toBe(false);
  });

  it("mirrors the picture and reaches every edge", () => {
    expect(nextFrame(makeHand({ reach: 1.9, x: 0.15, y: 0.15 }), null)).toMatchObject({ x: 1, y: 0 });
    expect(nextFrame(makeHand({ reach: 1.9, x: 0.85, y: 0.85 }), null)).toMatchObject({ x: 0, y: 1 });
    expect(nextFrame(makeHand({ reach: 1.9 }), null)).toMatchObject({ x: 0.5, y: 0.5 });
  });

  it("smooths the cursor but still arrives", () => {
    let frame: HandFrame | null = nextFrame(makeHand({ reach: 1.9 }), null);
    frame = nextFrame(makeHand({ reach: 1.9, x: 0.2 }), frame);
    expect(frame.x).toBeGreaterThan(0.5);
    expect(frame.x).toBeLessThan(0.95);
    for (let i = 0; i < 10; i += 1) frame = nextFrame(makeHand({ reach: 1.9, x: 0.2 }), frame);
    expect(frame.x).toBeGreaterThan(0.95);
  });
});

// ---------------------------------------------------------------- what Claude sends back

describe("checking Claude's waves", () => {
  const words = { title: "Star  Harbor", story: "Boats arrive.", hint: "Look first." };
  it("accepts a rule that can be played and refuses one that cannot", () => {
    const good = { sortBy: "color", docks: ["teal", "navy"], leave: { feature: "shape", value: "star" } };
    expect(toWave("dock", { ...words, rule: good }, 2)).toMatchObject({ title: "Star Harbor", rule: { kind: "dock", ...good } });
    expect(toWave("dock", { ...words, rule: good }, 4)).toBeNull();
    expect(toWave("dock", { ...words, hint: " ", rule: good }, 2)).toBeNull();
  });

  it("shortens long text at a word", () => {
    const short = tidy("word ".repeat(100), 50);
    expect(short.length).toBeLessThanOrEqual(50);
    expect(short.endsWith("word…")).toBe(true);
    expect(tidy("a b", 50)).toBe("a b");
  });
});
