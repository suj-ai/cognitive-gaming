import type { GameResult, Grade, LevelReason, Session, SkillId, Student } from "@/lib/training/types";

/**
 * How levels, XP and skill scores work. The one place these rules live: the
 * database checks ranges but never recalculates them.
 */

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 10;
/** One slip in a game of five or six rounds still moves up. */
export const LEVEL_UP_ACCURACY = 80;
export const LEVEL_DOWN_ACCURACY = 60;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

export const clampLevel = (level: number) => clamp(Math.round(level), MIN_LEVEL, MAX_LEVEL);

/**
 * In a game shared by several grades, Grade 6 and below start at level 1 and Grade 12
 * at level 7. A game made for one grade is already at that grade's height, so it
 * starts at level 1.
 */
export const startingLevel = (grade: Grade, ownGrade = false) => (ownGrade ? MIN_LEVEL : clampLevel(grade - 5));

export function currentLevel(student: Pick<Student, "grade" | "sessions">, gameId: string, ownGrade = false): number {
  return student.sessions.find((session) => session.gameId === gameId)?.nextLevel ?? startingLevel(student.grade, ownGrade);
}

export function nextLevel(level: number, accuracy: number): number {
  if (accuracy >= LEVEL_UP_ACCURACY) return clampLevel(level + 1);
  if (accuracy < LEVEL_DOWN_ACCURACY) return clampLevel(level - 1);
  return clampLevel(level);
}

// ---------------------------------------------------------------- levels that move during play
// Missions and climbing puzzles end at the level the student reached.

/** How far one game can move from where it started. The database checks this too. */
export const MISSION_RANGE = 3;
/** A level moves on the last few answers, counted since it last moved. */
export const ADAPT_WINDOW = 5;
const STUCK_AFTER = 3;
const COMFORTABLE_PACE = 0.6;
const LONG_BREAK_DAYS = 14;

/** One answer, as the adaptation sees it. */
export type Round = {
  /** False for something that had to be left alone. */
  target: boolean;
  correct: boolean;
  responded: boolean;
  /** Share of the time allowed that was used, 0 to 1. Null without an answer. */
  pace: number | null;
};

export const withinMission = (level: number, start: number) =>
  clampLevel(clamp(level, start - MISSION_RANGE, start + MISSION_RANGE));

/** A climbing puzzle moves after this many answers of the same kind in a row. */
export const CLIMB_STREAK = 2;

/**
 * The level of the next puzzle, or null to stay. `since` holds the answers since the
 * level last moved, oldest first: two right in a row move up, two wrong move down.
 */
export function climbLevel(level: number, start: number, since: boolean[]): number | null {
  const last = since.slice(-CLIMB_STREAK);
  if (last.length < CLIMB_STREAK || last.some((right) => right !== last[0])) return null;
  const next = withinMission(level + (last[0] ? 1 : -1), start);
  return next === level ? null : next;
}

/** The levels a student meets when every answer is right, so puzzles can be written ahead. */
export const perfectClimb = (start: number, rounds: number): number[] =>
  Array.from({ length: rounds }, (_, index) => withinMission(start + Math.floor(index / CLIMB_STREAK), start));

function reasonForStruggle(wrong: Round[]): LevelReason {
  const caughtDecoys = wrong.filter((round) => !round.target).length;
  const missed = wrong.filter((round) => round.target && !round.responded).length;
  if (caughtDecoys * 2 > wrong.length) return "impulsive";
  return missed * 2 > wrong.length ? "too-slow" : "mistakes";
}

/**
 * The level after the latest answer, or null to stay. `recent` holds the answers
 * since the level last moved, oldest first.
 */
export function adaptLevel(level: number, start: number, recent: Round[]): { level: number; reason: LevelReason } | null {
  const window = recent.slice(-ADAPT_WINDOW);
  const wrong = window.filter((round) => !round.correct);
  const move = (by: 1 | -1, reason: LevelReason) => {
    const next = withinMission(level + by, start);
    return next === level ? null : { level: next, reason };
  };
  const last = window.slice(-STUCK_AFTER);
  const stuck = last.length === STUCK_AFTER && last.every((round) => !round.correct);
  if (stuck || wrong.length >= 3) return move(-1, reasonForStruggle(wrong));
  if (window.length < ADAPT_WINDOW || wrong.length > 0) return null;
  const paces = window.flatMap((round) => (round.target && round.pace !== null ? [round.pace] : []));
  return paces.length >= 2 && average(paces) < COMFORTABLE_PACE ? move(1, "fast-accurate") : null;
}

export type Calibration = { level: number; because: "new" | "steady" | "rising" | "struggled" | "long-break" };

/** Where a mission starts, from the student's earlier results in it. `history` is newest first. */
export function missionStart(grade: Grade, history: Session[], now = Date.now()): Calibration {
  const last = history[0];
  if (!last) return { level: startingLevel(grade), because: "new" };
  const days = (now - Date.parse(last.finishedAt)) / (24 * 60 * 60 * 1000);
  if (days > LONG_BREAK_DAYS) return { level: clampLevel(last.nextLevel - 1), because: "long-break" };
  const recent = history.slice(0, 3);
  if (recent.length >= 2 && recent.every((session) => session.accuracy < LEVEL_DOWN_ACCURACY)) {
    return { level: clampLevel(last.nextLevel - 1), because: "struggled" };
  }
  return { level: clampLevel(last.nextLevel), because: last.nextLevel > last.level ? "rising" : "steady" };
}

export const xpFor = (accuracy: number, bestStreak: number) =>
  Math.round(35 + clamp(accuracy, 0, 100) * 0.65 + clamp(bestStreak, 0, 20) * 6);

export function toSession(params: {
  id: string;
  gameId: string;
  skill: SkillId;
  level: number;
  startedAt: string;
  finishedAt: string;
  result: GameResult;
}): Session {
  const { result, ...session } = params;
  const accuracy = Math.round(clamp(result.accuracy, 0, 100));
  const times = result.trials.map((trial) => trial.responseMs).filter((ms) => ms !== null);
  const first = result.path?.[0];
  const last = result.path?.at(-1);
  // A mission settles near the student's limit, so its accuracy says little about the level.
  const level = first ? clampLevel(first.level) : session.level;
  return {
    ...session,
    level,
    nextLevel: last ? withinMission(last.level, level) : nextLevel(level, accuracy),
    score: Math.max(0, Math.round(result.score)),
    accuracy,
    avgResponseMs: times.length > 0 ? Math.round(average(times)) : null,
    bestStreak: result.bestStreak,
    xp: xpFor(accuracy, result.bestStreak),
    summary: result.summary,
    metrics: result.metrics ?? null,
    path: result.path ?? null,
  };
}

/**
 * 70% the level reached, 30% recent accuracy. Null until the skill is trained, so
 * nothing is invented. It measures progress in these games: it is not a diagnosis.
 */
export function skillScore(sessions: Session[], skill: SkillId): number | null {
  const mine = sessions.filter((session) => session.skill === skill);
  if (mine.length === 0) return null;
  const latest = new Map<string, Session>();
  for (const session of mine) if (!latest.has(session.gameId)) latest.set(session.gameId, session);
  const level = average([...latest.values()].map((session) => session.nextLevel));
  const accuracy = average(mine.slice(0, 5).map((session) => session.accuracy));
  return Math.round((level / MAX_LEVEL) * 70 + accuracy * 0.3);
}

const SKILL_IDS: SkillId[] = ["memory", "logic", "focus", "spatial", "verbal"];

/** The average of the skills trained so far. */
export function overallScore(sessions: Session[]): number | null {
  const scores = SKILL_IDS.map((skill) => skillScore(sessions, skill)).filter((score) => score !== null);
  return scores.length > 0 ? Math.round(average(scores)) : null;
}

/** How the overall score moved in the last week. Zero when there is nothing to compare. */
export function weeklyChange(sessions: Session[], now = Date.now()): number {
  const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
  const before = overallScore(sessions.filter((session) => Date.parse(session.finishedAt) < weekAgo));
  const today = overallScore(sessions);
  return before === null || today === null ? 0 : today - before;
}
