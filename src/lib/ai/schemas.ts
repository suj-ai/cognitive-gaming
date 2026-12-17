import { z } from "zod";

import { COLORS, isPlayable, PATTERNS, SHAPES, WAVES, type MissionKind, type Rule, type Wave } from "@/games/mission/rules";

/**
 * What the browser and the server say to each other about AI, and what Claude may
 * answer. No request has a name in it: Claude never learns who a student is.
 */

const kind = z.enum(["dock", "signal", "echo"]);
const grade = z.number().int().min(1).max(12);
const level = z.number().int().min(1).max(10);
const percent = z.number().min(0).max(100);

const playedBefore = z.object({
  daysAgo: z.number().min(0).max(5000),
  startLevel: level,
  endLevel: level,
  accuracy: percent,
  processingSpeedMs: z.number().min(0).max(60_000).nullable(),
  rtVariability: z.number().min(0).max(10).nullable(),
  selectiveAttention: percent,
  impulseControl: percent,
  endurance: percent,
});
export type PlayedBefore = z.infer<typeof playedBefore>;

export const missionRequest = z.object({
  kind,
  grade,
  level,
  because: z.enum(["new", "steady", "rising", "struggled", "long-break"]),
  history: z.array(playedBefore).max(5),
});

const stats = z.object({
  total: z.number().int().min(0).max(60),
  right: z.number().int().min(0).max(60),
  missedTargets: z.number().int().min(0).max(60),
  caughtDecoys: z.number().int().min(0).max(60),
  wrongChoices: z.number().int().min(0).max(60),
  averageMs: z.number().min(0).max(60_000).nullable(),
});

export const waveRequest = z.object({
  kind,
  grade,
  startLevel: level,
  level,
  nextWave: z.number().int().min(2).max(WAVES),
  mission: z.string().max(120),
  lastRule: z.string().max(240),
  /** One for each wave so far. */
  waves: z.array(stats).min(1).max(WAVES),
});

export const companionRequest = z.object({
  kind,
  grade,
  level,
  rule: z.string().max(240),
  hint: z.string().max(240),
  lastChange: z.string().max(240),
  stats: stats.nullable(),
  question: z.string().trim().min(1).max(200),
});

export const insightRequest = z.object({
  grade,
  /** Newest first. */
  sessions: z
    .array(
      playedBefore.extend({
        game: z.string().max(60),
        input: z.enum(["tap", "drag", "keys", "hand"]),
      }),
    )
    .min(1)
    .max(12),
  skills: z.array(z.object({ skill: z.string().max(20), score: percent })).max(5),
});

export const puzzlesRequest = z.object({
  game: z.string().max(40),
  grade,
  /** One puzzle for each, in order. */
  levels: z.array(level).min(1).max(8),
  /** What this student had before, so it does not come again. */
  avoid: z.array(z.string().max(60)).max(24),
});

export type PuzzlesRequest = z.infer<typeof puzzlesRequest>;
export type MissionRequest = z.infer<typeof missionRequest>;
export type WaveRequest = z.infer<typeof waveRequest>;
export type CompanionRequest = z.infer<typeof companionRequest>;
export type InsightRequest = z.infer<typeof insightRequest>;

// ---------------------------------------------------------------- what Claude answers

const ruleFor = {
  dock: z.object({
    sortBy: z.enum(["shape", "color"]),
    docks: z.array(z.enum([...SHAPES, ...COLORS])),
    leave: z.object({ feature: z.enum(["shape", "color", "pattern"]), value: z.enum([...SHAPES, ...COLORS, ...PATTERNS]) }),
  }),
  signal: z.object({
    shape: z.enum(SHAPES).nullable(),
    color: z.enum(COLORS).nullable(),
    pattern: z.enum(PATTERNS).nullable(),
  }),
  echo: z.object({ match: z.enum(["shape", "color", "both"]) }),
};

const waveFor = (mission: MissionKind) =>
  z.object({ title: z.string(), story: z.string(), hint: z.string(), rule: ruleFor[mission] });

export const shiftBy = { down: -1, stay: 0, up: 1 } as const;
export type Shift = keyof typeof shiftBy;

/** A level move Claude may choose, and the level it leads to. */
export type Move = { shift: Shift; level: number };

/** Only moves that will really happen, so Claude cannot announce one that the limits then undo. */
export const movesFrom = (from: number, limit: (level: number) => number): Move[] =>
  (["down", "stay", "up"] as const)
    .map((shift) => ({ shift, level: from + shiftBy[shift] }))
    .filter((move) => limit(move.level) === move.level);

const levelShift = (moves: Move[]) => z.enum(moves.map((move) => move.shift) as [Shift, ...Shift[]]);

export const missionAnswer = (mission: MissionKind, moves: Move[]) =>
  z.object({ title: z.string(), greeting: z.string(), levelShift: levelShift(moves), reason: z.string(), firstWave: waveFor(mission) });

export const waveAnswer = (mission: MissionKind, moves: Move[]) =>
  z.object({ levelShift: levelShift(moves), message: z.string(), wave: waveFor(mission) });

export const companionAnswer = z.object({ reply: z.string() });

export const insightAnswer = z.object({
  summary: z.string(),
  strengths: z.array(z.string()),
  watch: z.array(z.string()),
  strategies: z.array(z.object({ title: z.string(), how: z.string() })),
});

// ---------------------------------------------------------------- what the app uses

export type Plan = { title: string; greeting: string; level: number; reason: string; wave: Wave };
export type Direction = { shift: -1 | 0 | 1; message: string; wave: Wave };
export type Insight = z.infer<typeof insightAnswer>;

/** Trims text for the screen at a word, so a long answer cannot break a layout. */
export function tidy(text: string, max: number): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max / 2)).trimEnd()}…`;
}

/** Claude's wave when its rule can be played at this level, or null to use a built-in one. */
export function toWave(mission: MissionKind, answer: { title: string; story: string; hint: string; rule: object }, at: number): Wave | null {
  const rule = { kind: mission, ...answer.rule } as Rule;
  if (!isPlayable(rule, at)) return null;
  const wave = { title: tidy(answer.title, 60), story: tidy(answer.story, 220), hint: tidy(answer.hint, 140), rule };
  return wave.title && wave.story && wave.hint ? wave : null;
}
