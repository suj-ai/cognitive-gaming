"use client";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask } from "@/games/climb/parts";
import type { Passage } from "@/games/inference/bank";
import { inferenceKind } from "@/games/inference/puzzle";
import type { GameProps } from "@/games/types";

export default function Inference(game: GameProps) {
  return (
    <Climb
      kind={inferenceKind}
      game={game}
      Board={Board}
      how="Read the passage, then choose what follows from it. Use only what the passage says, not what you know from elsewhere."
      summarize={(correct, total) => `Read ${correct} of ${total} passages correctly.`}
    />
  );
}

function Board({ spec, run }: BoardProps<Passage>) {
  return (
    <>
      <blockquote className="body-lg mb-6 rounded-md bg-tag px-5 py-4 text-ink">{spec.passage}</blockquote>
      <Ask run={run} question={spec.prompt} options={[spec.answer, ...spec.wrong]} answer={spec.answer} described={spec.passage} explanation={spec.explanation} hint={spec.hint} shuffled />
    </>
  );
}
