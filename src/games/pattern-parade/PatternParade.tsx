"use client";

import { useState } from "react";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { PictureOptions } from "@/games/climb/pictures";
import { Scene } from "@/games/climb/parts";
import { describe } from "@/games/mission/rules";
import { ShapeArt } from "@/games/mission/ShapeArt";
import { buildRow, explainPattern, patternKind, patternOptions, type PatternSpec } from "@/games/pattern-parade/puzzle";
import type { GameProps } from "@/games/types";

const QUESTION = "Which shape is missing?";

export default function PatternParade(game: GameProps) {
  return (
    <Climb
      kind={patternKind}
      game={game}
      Board={Board}
      how="Look at the row of shapes. They follow a pattern. Tap the shape that is missing."
      read={(spec) => `${spec.story} ${QUESTION}`}
      summarize={(correct, total) => `Finished ${correct} of ${total} patterns.`}
    />
  );
}

function Board({ spec, level, run }: BoardProps<PatternSpec>) {
  const { row, gap, answer } = buildRow(spec, level);
  const [options] = useState(() => patternOptions(spec, level));
  const revealed = run.lastCorrect !== null;
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <ol className="mb-6 flex flex-wrap gap-2 rounded-md bg-tag p-4 sm:gap-3">
        {row.map((item, index) => (
          <li key={index} className="h-11 w-11 sm:h-14 sm:w-14">
            {index !== gap || revealed ? (
              <ShapeArt item={item} className={`h-full w-full ${index === gap ? "mission-pop" : ""}`} />
            ) : (
              <span role="img" aria-label="Missing" className="flex h-full w-full items-center justify-center rounded-sm border-2 border-dashed border-violet-400 bg-card font-semibold text-violet-600">
                ?
              </span>
            )}
          </li>
        ))}
      </ol>
      <PictureOptions
        run={run}
        question={QUESTION}
        options={options.map((item) => ({ name: describe(item), art: <ShapeArt item={item} className="h-16 w-16" /> }))}
        answer={describe(answer)}
        described={`Row: ${row.map((item, index) => (index === gap ? "?" : describe(item))).join(", ")}.`}
        explanation={explainPattern(spec)}
      />
    </>
  );
}
