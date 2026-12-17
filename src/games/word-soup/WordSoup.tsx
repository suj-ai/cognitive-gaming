"use client";

import { useState } from "react";

import { Button } from "@/brand";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Feedback } from "@/games/GameFrame";
import { CHOICE } from "@/games/Options";
import type { GameProps } from "@/games/types";
import { soupKind, soupLetters, type SoupSpec } from "@/games/word-soup/puzzle";

export default function WordSoup(game: GameProps) {
  return (
    <Climb
      kind={soupKind}
      game={game}
      Board={Board}
      how="Read the clue. Tap the letters in the right order to make the word. Some letters may not belong."
      read={(spec) => spec.clue}
      summarize={(correct, total) => `Spelled ${correct} of ${total} words.`}
    />
  );
}

const TILE = `${CHOICE} heading-sm h-14 w-14 px-0! text-center uppercase disabled:opacity-30`;

function Board({ spec, level, run }: BoardProps<SoupSpec>) {
  const [letters] = useState(() => soupLetters(spec, level));
  /** Places in `letters`, in the order they were tapped. */
  const [placed, setPlaced] = useState<number[]>([]);
  const revealed = run.lastCorrect !== null;
  const spelled = placed.map((index) => letters[index]).join("");
  const full = placed.length === spec.word.length;
  return (
    <>
      <p className="heading-sm text-ink">{spec.clue}</p>
      <ol aria-label="Your word" className="my-6 flex flex-wrap gap-2">
        {Array.from(spec.word, (letter, index) => {
          const given = spelled[index];
          const tone = !revealed ? (given ? "border-violet-600 bg-violet-100" : "border-dashed border-violet-300 bg-card") : given === letter ? "border-success bg-success-tint" : "border-risk bg-risk-tint";
          return (
            <li key={index} className={`heading-sm flex h-14 w-12 items-center justify-center rounded-md border-2 uppercase text-ink ${tone}`}>
              {given ?? <span className="sr-only">empty</span>}
            </li>
          );
        })}
      </ol>
      {revealed ? null : (
        <>
          <div className="flex flex-wrap gap-3">
            {letters.map((letter, index) => (
              <button key={index} type="button" disabled={full || placed.includes(index)} onClick={() => setPlaced([...placed, index])} className={TILE}>
                {letter}
              </button>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap gap-4 pb-1">
            <Button
              disabled={!full}
              onClick={() =>
                run.submit({ correct: spelled === spec.word, prompt: `${spec.clue} Letters: ${letters.join(", ")}.`, answer: spelled, expected: spec.word })
              }
            >
              Check My Word
            </Button>
            <Button variant="charcoal" disabled={placed.length === 0} onClick={() => setPlaced(placed.slice(0, -1))}>
              Take One Back
            </Button>
          </div>
        </>
      )}
      <Feedback run={run}>
        The word is <strong className="font-semibold">{spec.word}</strong>.
      </Feedback>
    </>
  );
}
