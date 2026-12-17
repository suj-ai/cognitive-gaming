"use client";

import { useState } from "react";

import { askCase, caseKind, casePlan, noteText, type CaseSpec } from "@/games/case-notes/puzzle";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask, Scene } from "@/games/climb/parts";
import { StudyTime } from "@/games/climb/StudyTime";
import type { GameProps } from "@/games/types";

export default function CaseNotes(game: GameProps) {
  return (
    <Climb
      kind={caseKind}
      game={game}
      Board={Board}
      how="Read the detective's notes before the time is up. Then they close, and you answer from memory. You do not know what the question will be."
      summarize={(correct, total) => `Remembered the key detail in ${correct} of ${total} cases.`}
    />
  );
}

function Board({ spec, level, run }: BoardProps<CaseSpec>) {
  const [closed, setClosed] = useState(false);
  const [asked] = useState(() => askCase(spec, level));
  const notes = spec.notes.map(noteText);
  if (!closed) {
    return (
      <>
        <Scene title={spec.title} story={spec.story} />
        <StudyTime
          seconds={casePlan(level).seconds}
          onReady={() => {
            run.startClock();
            setClosed(true);
          }}
        >
          <ol className="space-y-2">
            {notes.map((note) => (
              <li key={note} className="body rounded-sm bg-tag px-4 py-3 text-ink">
                {note}
              </li>
            ))}
          </ol>
        </StudyTime>
      </>
    );
  }
  return <Ask run={run} question={asked.question} options={asked.options} answer={asked.answer} described={notes.join(" ")} explanation={asked.explanation} detail={{ notes: notes.length }} />;
}
