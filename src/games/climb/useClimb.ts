"use client";

import { useRef, useState } from "react";

import type { GameProps } from "@/games/types";
import { useRun, type Run } from "@/games/useRun";
import { climbLevel } from "@/lib/training/progression";
import type { LevelStep, Trial } from "@/lib/training/types";

/** A run whose level moves between rounds: two right in a row go up, two wrong go down. */
export function useClimb<T>({
  total,
  start,
  first,
  make,
  onAnswer,
  onFinish,
  summarize,
}: {
  total: number;
  start: number;
  first: T | (() => T);
  /** Builds the next round. Called once for each, from a button press. */
  make: (level: number) => T;
  /** Hears about every answer, and the level that comes next. */
  onAnswer?: (correct: boolean, nextLevel: number) => void;
  onFinish: GameProps["onFinish"];
  summarize: (correct: number, trials: Trial[]) => string;
}): { run: Run; round: T } {
  const [round, setRound] = useState(first);
  const [level, setLevel] = useState(start);
  const [upcoming, setUpcoming] = useState(start);
  const since = useRef<boolean[]>([]);
  const answered = useRef(-1);
  const path = useRef<LevelStep[]>([{ at: 0, level: start, reason: "start" }]);

  const run = useRun({
    total,
    summarize: (correct, trials) => {
      const end = path.current.at(-1)!.level;
      const moved = end === start ? `Stayed at level ${end}.` : `Went from level ${start} to level ${end}.`;
      return `${summarize(correct, trials)} ${moved}`;
    },
    onFinish: (result) => onFinish({ ...result, path: path.current }),
  });

  const submit: Run["submit"] = (answer) => {
    if (answered.current >= run.index) return;
    answered.current = run.index;
    since.current.push(answer.correct);
    const next = climbLevel(level, start, since.current);
    if (next !== null) {
      since.current = [];
      path.current.push({ at: run.index + 1, level: next, reason: next > level ? "fast-accurate" : "mistakes" });
      setUpcoming(next);
    }
    run.submit({ ...answer, detail: { ...answer.detail, level } });
    onAnswer?.(answer.correct, next ?? level);
  };

  const next = () => {
    if (run.index + 1 < total) {
      setRound(make(upcoming));
      setLevel(upcoming);
    }
    run.next();
  };

  const levelNote =
    upcoming > level ? `Two in a row, so you climb to level ${upcoming}.` : upcoming < level ? `The next one is a step easier, at level ${upcoming}.` : undefined;
  return { run: { ...run, submit, next, level, levelNote }, round };
}
