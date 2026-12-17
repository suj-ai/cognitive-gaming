"use client";

import type { ReactNode } from "react";

import { Button, Notice, ProgressBar } from "@/brand";
import type { Run } from "@/games/useRun";
import { MAX_LEVEL } from "@/lib/training/progression";

/** The card every game sits in: the rule, the round and the puzzle. */
export function GameFrame({ run, rule, children }: { run: Run; rule: string; children: ReactNode }) {
  const answered = run.index + (run.lastCorrect === null ? 0 : 1);
  return (
    <section className="rounded-xl bg-card p-5 shadow-card sm:p-8">
      <ProgressBar
        space="cogni"
        label={`Round ${run.index + 1} of ${run.total}`}
        value={(answered / run.total) * 100}
        detail={rule}
      />
      {run.level === undefined ? null : <LevelLadder level={run.level} />}
      <div className="mt-6">{children}</div>
    </section>
  );
}

/** Where this round is on the way from level 1 to level 10. */
export function LevelLadder({ level }: { level: number }) {
  return (
    <div className="mt-4 flex items-center gap-3">
      <p className="label whitespace-nowrap text-violet-600">Level {level}</p>
      <div aria-hidden className="flex flex-1 items-end gap-1">
        {Array.from({ length: MAX_LEVEL }, (_, index) => (
          <span
            key={index}
            className={`flex-1 rounded-sm ${index < level ? "bg-violet-400" : "bg-tag"}`}
            style={{ height: 5 + index * 1.5 }}
          />
        ))}
      </div>
    </div>
  );
}

/** Shows after each answer, with the reason and the button to go on. */
export function Feedback({
  run,
  title,
  children,
}: {
  run: Run;
  /** Replaces "Right!" or "Not this time". */
  title?: string;
  children: ReactNode;
}) {
  if (run.lastCorrect === null) return null;
  return (
    <Notice
      className="mt-6"
      status={run.lastCorrect ? "on-track" : "needs-attention"}
      title={title ?? (run.lastCorrect ? "Right!" : "Not this time")}
      action={
        <Button autoFocus onClick={run.next}>
          {run.index + 1 === run.total ? "Finish the Game" : "Next Round"}
        </Button>
      }
    >
      {children}
      {run.levelNote ? <strong className="mt-2 block font-semibold">{run.levelNote}</strong> : null}
    </Notice>
  );
}
