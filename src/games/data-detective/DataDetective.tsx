"use client";

import { useState } from "react";

import { BarList } from "@/brand";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask, Scene } from "@/games/climb/parts";
import { askData, dataKind, type DataSpec } from "@/games/data-detective/puzzle";
import type { GameProps } from "@/games/types";

export default function DataDetective(game: GameProps) {
  return (
    <Climb
      kind={dataKind}
      game={game}
      Board={Board}
      how="Study the chart. Four statements follow, and only one is true. Work it out, do not guess by eye. Paper helps."
      summarize={(correct, total) => `Found the true statement in ${correct} of ${total} charts.`}
    />
  );
}

function Board({ spec, level, run }: BoardProps<DataSpec>) {
  const [asked] = useState(() => askData(spec, level));
  // Data with too little to ask about was turned away before it came here.
  if (!asked) return null;
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <div className="mb-6">
        <BarList title={spec.title} measure={`Number of ${spec.unit}`} items={spec.rows} max={Math.max(...spec.rows.map((row) => row.value))} />
      </div>
      <Ask
        run={run}
        question={asked.question}
        options={asked.options}
        answer={asked.answer}
        described={`${spec.unit}: ${spec.rows.map((row) => `${row.label} ${row.value}`).join(", ")}.`}
        explanation={asked.explanation}
      />
    </>
  );
}
