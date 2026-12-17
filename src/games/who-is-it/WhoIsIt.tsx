"use client";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { PictureOptions } from "@/games/climb/pictures";
import { Scene } from "@/games/climb/parts";
import { describe } from "@/games/mission/rules";
import { ShapeArt } from "@/games/mission/ShapeArt";
import type { GameProps } from "@/games/types";
import { clueText, suspectsLeft, whoKind, type WhoSpec } from "@/games/who-is-it/puzzle";

export default function WhoIsIt(game: GameProps) {
  return (
    <Climb
      kind={whoKind}
      game={game}
      Board={Board}
      how="Read every clue. Cross out the shapes that do not fit, in your head. Only one is left."
      read={(spec) => [spec.story, ...spec.clues.map(clueText), "Who is it?"].join(" ")}
      summarize={(correct, total) => `Found the right one in ${correct} of ${total} cases.`}
    />
  );
}

function Board({ spec, run }: BoardProps<WhoSpec>) {
  const clues = spec.clues.map(clueText);
  const [answer] = suspectsLeft(spec.suspects, spec.clues);
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <ul className="mb-6 grid gap-2 sm:grid-cols-2">
        {clues.map((clue) => (
          <li key={clue} className="title rounded-sm bg-tag px-4 py-3 text-ink">
            {clue}
          </li>
        ))}
      </ul>
      <PictureOptions
        run={run}
        question="Who is it?"
        wide
        options={spec.suspects.map((item) => ({ name: describe(item), art: <ShapeArt item={item} className="h-14 w-14 sm:h-16 sm:w-16" /> }))}
        answer={describe(answer)}
        described={`Suspects: ${spec.suspects.map(describe).join(", ")}. Clues: ${clues.join(" ")}`}
        explanation={`Only the ${describe(answer)} fits every clue.`}
      />
    </>
  );
}
