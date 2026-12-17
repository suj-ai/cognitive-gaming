export const GRADES = [6, 7, 8, 9, 10, 11, 12] as const;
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

/** What a game hands back when it ends. */
export type GameResult = {
  score: number;
  /** 0 to 100. This alone decides the next level. */
  accuracy: number;
  bestStreak: number;
  summary: string;
  trials: Trial[];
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
};

export type Student = {
  id: string;
  name: string;
  grade: Grade;
  xp: number;
  /** Newest first. */
  sessions: Session[];
};
