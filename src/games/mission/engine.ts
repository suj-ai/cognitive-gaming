import { describe, type Stimulus, type Wave } from "@/games/mission/rules";
import { adaptLevel, withinMission, type Round } from "@/lib/training/progression";
import { measure } from "@/lib/training/metrics";
import type { GameResult, InputKind, LevelReason, LevelStep, Trial } from "@/lib/training/types";

/** One mission in progress. Every function here returns a new one, so tests can play without a screen. */
export type Mission = {
  start: number;
  level: number;
  path: LevelStep[];
  trials: Trial[];
  /** The answers since the level last moved. */
  recent: Round[];
  streak: number;
  bestStreak: number;
  /** Wrong answers in a row. Two bring up a hint. */
  missesInARow: number;
};

export type Answer = { choice: number | "catch" | null; ms: number; input: InputKind };

export const HINT_AFTER = 2;

export const startMission = (level: number): Mission => ({
  start: level,
  level,
  path: [{ at: 0, level, reason: "start" }],
  trials: [],
  recent: [],
  streak: 0,
  bestStreak: 0,
  missesInARow: 0,
});

export const isRight = (stimulus: Stimulus, choice: Answer["choice"]) =>
  stimulus.target ? (stimulus.dock === null ? choice !== null : choice === stimulus.dock) : choice === null;

function answerText(wave: Wave, choice: Answer["choice"]): string {
  if (choice === null) return "Left alone";
  return wave.rule.kind === "dock" ? `${wave.rule.docks[Number(choice)]} dock` : wave.rule.kind === "echo" ? "Match" : "Caught";
}

/** Scores one answer, and moves the level when the last few call for it. */
export function answer(
  mission: Mission,
  { wave, waveIndex, stimulus, allowedMs, reply }: { wave: Wave; waveIndex: number; stimulus: Stimulus; allowedMs: number; reply: Answer },
): { mission: Mission; correct: boolean; moved: LevelStep | null } {
  const { choice, ms, input } = reply;
  const correct = isRight(stimulus, choice);
  const responded = choice !== null;
  const trial: Trial = {
    prompt: describe(stimulus.item),
    answer: answerText(wave, choice),
    expected: answerText(wave, stimulus.target ? (stimulus.dock ?? "catch") : null),
    correct,
    responseMs: responded ? Math.round(ms) : null,
    detail: { target: stimulus.target, level: mission.level, wave: waveIndex + 1, input: responded ? input : null, allowedMs },
  };
  const trials = [...mission.trials, trial];
  const recent = [...mission.recent, { target: stimulus.target, correct, responded, pace: responded ? ms / allowedMs : null }];
  const move = adaptLevel(mission.level, mission.start, recent);
  const moved = move && { at: trials.length, ...move };
  const streak = correct ? mission.streak + 1 : 0;
  return {
    correct,
    moved,
    mission: {
      ...mission,
      trials,
      level: moved ? moved.level : mission.level,
      path: moved ? [...mission.path, moved] : mission.path,
      recent: moved ? [] : recent,
      streak,
      bestStreak: Math.max(mission.bestStreak, streak),
      missesInARow: correct ? 0 : mission.missesInARow + 1,
    },
  };
}

/** Applies the coach's choice between waves. It can move by one, inside the same limits. */
export function coachLevel(mission: Mission, shift: number): Mission {
  const level = withinMission(mission.level + Math.sign(shift), mission.start);
  if (level === mission.level) return mission;
  return { ...mission, level, path: [...mission.path, { at: mission.trials.length, level, reason: "coach" }], recent: [] };
}

/** How a wave went. This is what Claude sees between waves. */
export function waveStats(mission: Mission, waveIndex: number) {
  const trials = mission.trials.filter((trial) => trial.detail?.wave === waveIndex + 1);
  const count = (check: (trial: Trial) => boolean) => trials.filter(check).length;
  const times = trials.flatMap((trial) => (trial.correct && trial.responseMs !== null ? [trial.responseMs] : []));
  return {
    total: trials.length,
    right: count((trial) => trial.correct),
    missedTargets: count((trial) => trial.detail?.target === true && trial.responseMs === null),
    caughtDecoys: count((trial) => trial.detail?.target === false && trial.responseMs !== null),
    wrongChoices: count((trial) => trial.detail?.target === true && trial.responseMs !== null && !trial.correct),
    averageMs: times.length > 0 ? Math.round(times.reduce((sum, ms) => sum + ms, 0) / times.length) : null,
  };
}
export type WaveStats = ReturnType<typeof waveStats>;

/** What the companion says when the level moves. Claude adds more between waves. */
export function explainMove(reason: LevelReason, up: boolean): string {
  switch (reason) {
    case "fast-accurate":
      return "Five right in a row, and quick too. I am speeding things up.";
    case "mistakes":
      return "That was a tricky patch, so I am slowing down. Take a proper look at each one.";
    case "too-slow":
      return "Some got away, so I am giving you more time for each one.";
    case "impulsive":
      return "A few decoys tricked you, so I am slowing down. Check first, then move.";
    case "coach":
      return up ? "You looked ready for more, so this wave is a step up." : "I made this wave a little easier, so you can find your rhythm.";
    default:
      return "Let us begin.";
  }
}

export function finishMission(mission: Mission): GameResult {
  const { trials, path, bestStreak, start, level } = mission;
  const right = trials.filter((trial) => trial.correct).length;
  const accuracy = trials.length > 0 ? (right / trials.length) * 100 : 0;
  const journey = level > start ? `climbed from level ${start} to ${level}` : level < start ? `settled at level ${level}` : `held level ${level}`;
  return {
    score: right * 10 + bestStreak * 10,
    accuracy,
    bestStreak,
    trials,
    path,
    metrics: measure(trials),
    summary: `Got ${right} of ${trials.length} right and ${journey}.`,
  };
}
