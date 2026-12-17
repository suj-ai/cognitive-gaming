"use client";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask } from "@/games/climb/parts";
import type { GameProps } from "@/games/types";
import { palKind, type PalSpec } from "@/games/word-pals/puzzle";

export default function WordPals(game: GameProps) {
  return (
    <Climb
      kind={palKind}
      game={game}
      Board={Board}
      how="Read the question and tap the word that fits best. Say the words out loud if it helps."
      read={(spec) => `${spec.prompt.replace(/_+/g, "blank")} ${[spec.answer, ...spec.wrong].sort().join(", ")}`}
      summarize={(correct, total) => `Found ${correct} of ${total} words.`}
    />
  );
}

function Board({ spec, run }: BoardProps<PalSpec>) {
  return <Ask run={run} question={spec.prompt} options={[spec.answer, ...spec.wrong]} answer={spec.answer} described="" explanation={spec.explanation} hint={spec.hint} shuffled />;
}
