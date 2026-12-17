"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { GameResult, Trial } from "@/lib/training/types";

type Answer = Omit<Trial, "responseMs"> & {
  /**
   * Marks for this round, out of 1. Defaults to all or nothing. Rounds can be worth
   * more or less than 1, as long as a perfect game adds up to the number of rounds.
   */
  credit?: number;
  /** True when the student ran out of time, so there is no response time. */
  timedOut?: boolean;
};

/** Keeps time and score across the rounds of a game. */
export function useRun({
  total,
  onFinish,
  summarize,
}: {
  total: number;
  onFinish: (result: GameResult) => void;
  /** One or two sentences for the student and teacher. */
  summarize: (correct: number, trials: Trial[]) => string;
}) {
  const [index, setIndex] = useState(0);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const tally = useRef({ credit: 0, streak: 0, best: 0, trials: [] as Trial[], done: false });
  const startedAt = useRef(0);

  useEffect(() => {
    startedAt.current = performance.now();
  }, [index]);

  /** Restarts the clock, for rounds that show something before the question. */
  const startClock = useCallback(() => {
    startedAt.current = performance.now();
  }, []);

  const submit = ({ credit, timedOut, ...trial }: Answer) => {
    const now = tally.current;
    // A key press and a timer can both answer before React draws again. Only the first counts.
    if (now.trials.length > index) return;
    now.credit += credit ?? (trial.correct ? 1 : 0);
    now.streak = trial.correct ? now.streak + 1 : 0;
    now.best = Math.max(now.best, now.streak);
    const responseMs = timedOut ? null : Math.round(performance.now() - startedAt.current);
    now.trials.push({ ...trial, responseMs });
    setLastCorrect(trial.correct);
  };

  const next = () => {
    if (index + 1 < total) {
      setLastCorrect(null);
      setIndex(index + 1);
      return;
    }
    const { credit, best, trials, done } = tally.current;
    if (done) return;
    tally.current.done = true;
    onFinish({
      score: Math.round(credit * 30) + best * 10,
      accuracy: (credit / total) * 100,
      bestStreak: best,
      trials,
      summary: summarize(trials.filter((trial) => trial.correct).length, trials),
    });
  };

  return { index, total, lastCorrect, submit, next, startClock };
}

export type Run = ReturnType<typeof useRun> & {
  /** The level of this round, in games where it moves. */
  level?: number;
  /** Says that the next round is harder or easier. Set once this one is answered. */
  levelNote?: string;
};
