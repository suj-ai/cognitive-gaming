"use client";

import type { ReactNode } from "react";

import { Button, Notice, ProgressBar } from "@/brand";
import type { Run } from "@/games/useRun";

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
      <div className="mt-6">{children}</div>
    </section>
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
    </Notice>
  );
}
