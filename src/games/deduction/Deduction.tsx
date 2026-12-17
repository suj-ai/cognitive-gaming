"use client";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask } from "@/games/climb/parts";
import { deductionKind } from "@/games/deduction/kind";
import type { ClueQuestion } from "@/games/deduction/puzzle";
import type { GameProps } from "@/games/types";

export default function Deduction(game: GameProps) {
  return (
    <Climb
      kind={deductionKind}
      game={game}
      Board={Board}
      how="Use every clue. Only one answer fits. Drawing a line or a small table on paper helps."
      summarize={(correct, total) => `Solved ${correct} of ${total} puzzles.`}
    />
  );
}

function Board({ spec, run }: BoardProps<ClueQuestion>) {
  const clues = spec.clues ?? [];
  return (
    <>
      {clues.length > 0 ? (
        <ul className="mb-6 space-y-2">
          {clues.map((clue) => (
            <li key={clue} className="body rounded-sm bg-tag px-4 py-2 text-ink">
              {clue}
            </li>
          ))}
        </ul>
      ) : null}
      <Ask run={run} question={spec.prompt} options={[spec.answer, ...spec.wrong]} answer={spec.answer} described={clues.join(" ")} explanation={spec.explanation} hint={spec.hint} shuffled />
    </>
  );
}
