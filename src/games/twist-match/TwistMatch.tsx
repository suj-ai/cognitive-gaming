"use client";

import { useState } from "react";

import { tokens } from "@/brand";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { PictureOptions } from "@/games/climb/pictures";
import { Scene } from "@/games/climb/parts";
import { PIECE_SIZE, settle, twistKind, twistOptions, twistPlan, type Cell, type TwistSpec } from "@/games/twist-match/puzzle";
import type { GameProps } from "@/games/types";

const QUESTION = "Which piece is the same, only turned?";

export default function TwistMatch(game: GameProps) {
  return (
    <Climb
      kind={twistKind}
      game={game}
      Board={Board}
      how="Look at the piece. Find the same piece below. It has been turned, but never flipped over."
      read={(spec) => `${spec.story} ${QUESTION}`}
      summarize={(correct, total) => `Matched ${correct} of ${total} pieces.`}
    />
  );
}

function Piece({ cells, color, label, className }: { cells: Cell[]; color: string; label?: string; className: string }) {
  const placed = settle(cells);
  const size = Math.max(3, ...placed.map((cell) => Math.max(cell.row, cell.col) + 1));
  return (
    <svg viewBox={`-0.1 -0.1 ${Math.min(size, PIECE_SIZE) + 0.2} ${Math.min(size, PIECE_SIZE) + 0.2}`} className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {placed.map(({ row, col }) => (
        <rect key={`${row} ${col}`} x={col + 0.04} y={row + 0.04} width={0.92} height={0.92} rx={0.14} fill={color} />
      ))}
    </svg>
  );
}

const inWords = (cells: Cell[]) => settle(cells).map(({ row, col }) => `row ${row + 1} column ${col + 1}`).join(", ");

function Board({ spec, level, run }: BoardProps<TwistSpec>) {
  const [{ options, answer }] = useState(() => twistOptions(spec, level));
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <div className="mb-6 flex justify-center rounded-md bg-tag p-5">
        <Piece cells={spec.cells} color={tokens["chart-1"]} className="h-32 w-32" label={`The piece: ${inWords(spec.cells)}`} />
      </div>
      <PictureOptions
        run={run}
        question={QUESTION}
        options={options.map((cells) => ({ name: inWords(cells), art: <Piece cells={cells} color={tokens["chart-2"]} className="h-20 w-20" /> }))}
        answer={inWords(options[answer])}
        described={`Piece: ${inWords(spec.cells)}.`}
        explanation={
          twistPlan(level).mirrored
            ? "Turn the piece in your head like a steering wheel. The mirror piece looks close, but no turn makes it match."
            : "Turn the piece in your head like a steering wheel until it fits."
        }
      />
    </>
  );
}
