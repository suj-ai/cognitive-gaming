"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

import type { Answer } from "@/games/mission/engine";
import { gapMs, type Stimulus } from "@/games/mission/rules";

const READY_MS = 1500;
/** Extra time for a shape that is already on its way to a dock. */
const HOLD_GRACE_MS = 1500;
const HOLD_CHECK_MS = 100;

export type Result = { correct: boolean; choice: Answer["choice"] };

/** Shows a wave one shape at a time, keeps the clock and moves on by itself. */
export function useWave({
  deck,
  running,
  timeAllowed,
  onReply,
  onDone,
}: {
  deck: Stimulus[];
  /** False while paused. The shape on screen then starts again. */
  running: boolean;
  /** Read when a shape appears, so a new level changes the pace straight away. */
  timeAllowed: () => number;
  /** Scores the answer and says whether it was right. */
  onReply: (stimulus: Stimulus, allowedMs: number, reply: Answer) => boolean;
  onDone: () => void;
}) {
  const [shown, setShown] = useState<{ index: number; allowedMs: number } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const shownAt = useRef(0);
  const holding = useRef(false);
  /** The shape already answered. A tap and the clock can both answer before React draws again. */
  const answered = useRef(-1);
  const stimulus = shown ? deck[shown.index] : null;

  const reply = useCallback(
    (choice: Answer["choice"], input: Answer["input"]) => {
      if (!running || !shown || answered.current >= shown.index) return;
      const current = deck[shown.index];
      // Nothing to match yet, so a press does not count.
      if (current.lead && choice !== null) return;
      answered.current = shown.index;
      holding.current = false;
      const ms = performance.now() - shownAt.current;
      setResult({ choice, correct: onReply(current, shown.allowedMs, { choice, ms, input }) });
    },
    [deck, onReply, running, shown],
  );

  const show = useEffectEvent((index: number) => {
    setResult(null);
    if (index < deck.length) setShown({ index, allowedMs: timeAllowed() });
    else onDone();
  });
  const runOut = useEffectEvent(() => reply(null, "tap"));

  useEffect(() => {
    if (!running) return;
    let timer = 0;
    const after = (ms: number, work: () => void) => {
      timer = window.setTimeout(work, ms);
    };
    if (!shown) {
      after(READY_MS, () => show(0));
    } else if (result) {
      after(gapMs(Math.random), () => show(shown.index + 1));
    } else {
      shownAt.current = performance.now();
      const check = () => {
        const late = performance.now() - shownAt.current - shown.allowedMs;
        if (holding.current && late < HOLD_GRACE_MS) after(HOLD_CHECK_MS, check);
        else runOut();
      };
      after(shown.allowedMs, check);
    }
    return () => window.clearTimeout(timer);
  }, [running, shown, result]);

  /** Boards call this while a shape is being carried. */
  const hold = useCallback((value: boolean) => {
    holding.current = value;
  }, []);

  return { stimulus, index: shown?.index ?? -1, allowedMs: shown?.allowedMs ?? 0, result, reply, hold };
}
export type WaveRun = ReturnType<typeof useWave>;
