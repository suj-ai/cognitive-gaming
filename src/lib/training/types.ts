export const GRADES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
export type Grade = (typeof GRADES)[number];

export type SkillId = "memory" | "logic" | "focus" | "spatial" | "verbal";

export type Seat = { id: string; name: string };

/** A class as its students see it. */
export type Room = {
  id: string;
  school: string;
  grade: Grade;
  section: string;
  code: string;
  students: Seat[];
};

/** One answer inside a game. */
export type Trial = {
  prompt: string;
  answer: string;
  expected: string;
  correct: boolean;
  responseMs: number | null;
  /** Anything specific to one game, such as hearts left or exposure time. */
  detail?: Record<string, string | number | boolean | null>;
};

/** How a student answered in a mission. Speeds are only comparable within one kind. */
export type InputKind = "tap" | "drag" | "keys" | "hand";

/** Why the level moved during play. */
export type LevelReason = "start" | "fast-accurate" | "mistakes" | "too-slow" | "impulsive" | "coach";

/** The level after a number of answers. */
export type LevelStep = { at: number; level: number; reason: LevelReason };

/** What a mission measures, on top of accuracy. See src/lib/training/metrics.ts. */
export type Metrics = {
  /** Typical time to a right answer. Null without any. */
  processingSpeedMs: number | null;
  /** Spread of those times divided by their average. Null with too few to tell. */
  rtVariability: number | null;
  /** 0 to 100. Targets caught, less decoys caught. */
  selectiveAttention: number;
  /** 0 to 100. Decoys left alone. */
  impulseControl: number;
  /** 0 to 100. How well the last third held up against the first. */
  endurance: number;
  input: InputKind;
  levels: Array<{ level: number; right: number; total: number }>;
};

/** What a game hands back when it ends. */
export type GameResult = {
  score: number;
  /** 0 to 100. This alone decides the next level, unless the game sent a path. */
  accuracy: number;
  bestStreak: number;
  summary: string;
  trials: Trial[];
  /** Missions only. */
  metrics?: Metrics;
  /** Missions and climbing puzzles: the level as it moved during play. The first step is the start. */
  path?: LevelStep[];
};

export type Session = {
  id: string;
  gameId: string;
  skill: SkillId;
  level: number;
  nextLevel: number;
  score: number;
  accuracy: number;
  avgResponseMs: number | null;
  bestStreak: number;
  xp: number;
  summary: string;
  startedAt: string;
  finishedAt: string;
  /** Missing for puzzle games, and for results saved before missions existed. */
  metrics?: Metrics | null;
  path?: LevelStep[] | null;
};

export type Student = {
  id: string;
  name: string;
  grade: Grade;
  xp: number;
  /** Newest first. */
  sessions: Session[];
};
