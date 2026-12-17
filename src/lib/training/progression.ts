import type { GameResult, Grade, Session, SkillId, Student } from "@/lib/training/types";

/**
 * How levels, XP and skill scores work. The one place these rules live: the
 * database checks ranges but never recalculates them.
 */

export const MIN_LEVEL = 1;
export const MAX_LEVEL = 10;
export const LEVEL_UP_ACCURACY = 85;
export const LEVEL_DOWN_ACCURACY = 60;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

export const clampLevel = (level: number) => clamp(Math.round(level), MIN_LEVEL, MAX_LEVEL);

/** Grade 6 starts at level 1 and Grade 12 at level 7, leaving room to grow. */
export const startingLevel = (grade: Grade) => clampLevel(grade - 5);

export function currentLevel(student: Pick<Student, "grade" | "sessions">, gameId: string): number {
  return student.sessions.find((session) => session.gameId === gameId)?.nextLevel ?? startingLevel(student.grade);
}

export function nextLevel(level: number, accuracy: number): number {
  if (accuracy >= LEVEL_UP_ACCURACY) return clampLevel(level + 1);
  if (accuracy < LEVEL_DOWN_ACCURACY) return clampLevel(level - 1);
  return clampLevel(level);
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
  return {
    ...session,
    nextLevel: nextLevel(session.level, accuracy),
    score: Math.max(0, Math.round(result.score)),
    accuracy,
    avgResponseMs: times.length > 0 ? Math.round(average(times)) : null,
    bestStreak: result.bestStreak,
    xp: xpFor(accuracy, result.bestStreak),
    summary: result.summary,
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
