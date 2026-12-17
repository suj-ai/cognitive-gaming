"use client";

import type { Analogy } from "@/games/analogies/bank";
import { ANALOGY_PROMPT, analogyKind, describeAnalogy } from "@/games/analogies/puzzle";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask } from "@/games/climb/parts";
import type { GameProps } from "@/games/types";

export default function Analogies(game: GameProps) {
  return (
    <Climb
      kind={analogyKind}
      game={game}
      Board={Board}
      how="Work out how the first pair is linked, then choose the word that links the second pair in the same way."
      summarize={(correct, total) => `Completed ${correct} of ${total} pairs.`}
    />
  );
}

function Board({ spec, run }: BoardProps<Analogy>) {
  return (
    <>
      <Matrix terms={spec.terms} />
      <Ask run={run} question={ANALOGY_PROMPT} options={[spec.answer, ...spec.wrong]} answer={spec.answer} described={describeAnalogy(spec)} explanation={spec.explanation} hint={spec.hint} shuffled />
    </>
  );
}

function Matrix({ terms }: Pick<Analogy, "terms">) {
  const [a, b, c] = terms;
  const cell = "flex min-h-16 items-center justify-center rounded-md px-1 py-3 text-center text-sm font-semibold sm:text-lg";
  return (
    <div
      role="img"
      aria-label={describeAnalogy({ terms })}
      className="mb-6 grid grid-cols-[1fr_auto_1fr] items-center gap-x-2 gap-y-3 sm:gap-x-4"
    >
      <span className={`${cell} bg-tag text-ink`}>{a}</span>
      <span className="body-sm text-ink-muted">is to</span>
      <span className={`${cell} bg-tag text-ink`}>{b}</span>
      <span className={`${cell} bg-tag text-ink`}>{c}</span>
      <span className="body-sm text-ink-muted">is to</span>
      <span className={`${cell} border-2 border-dashed border-violet-300 text-violet-600`}>?</span>
    </div>
  );
}
