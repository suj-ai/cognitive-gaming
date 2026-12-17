"use client";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask, Scene } from "@/games/climb/parts";
import { flawKind, type FlawSpec } from "@/games/flaw-finder/puzzle";
import type { GameProps } from "@/games/types";

export default function FlawFinder(game: GameProps) {
  return (
    <Climb
      kind={flawKind}
      game={game}
      Board={Board}
      how="Each argument sounds fine at first. Find the step that does not hold. You may agree with the point and still find the flaw."
      summarize={(correct, total) => `Found the flaw in ${correct} of ${total} arguments.`}
    />
  );
}

function Board({ spec, run }: BoardProps<FlawSpec>) {
  return (
    <>
      <Scene title={spec.title} />
      <blockquote className="body-lg mb-6 rounded-md bg-tag px-5 py-4 text-ink">{spec.argument}</blockquote>
      <Ask run={run} question={spec.prompt} options={[spec.answer, ...spec.wrong]} answer={spec.answer} described={spec.argument} explanation={spec.explanation} hint={spec.hint} shuffled />
    </>
  );
}
