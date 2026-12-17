"use client";

import { useState } from "react";

import { useClimb } from "@/games/climb/useClimb";
import { Feedback, GameFrame } from "@/games/GameFrame";
import { Options } from "@/games/Options";
import { buildTruthRound, type TruthRound } from "@/games/truth-tellers/puzzle";
import type { GameProps } from "@/games/types";
import type { Run } from "@/games/useRun";

const ROUNDS = 6;

export default function TruthTellers({ level, onFinish }: GameProps) {
  const { run, round } = useClimb({
    total: ROUNDS,
    start: level,
    first: () => buildTruthRound(level),
    make: buildTruthRound,
    onFinish,
    summarize: (correct) => `Found the liars in ${correct} of ${ROUNDS} groups.`,
  });
  return (
    <GameFrame run={run} rule="Each person either always tells the truth or always lies">
      <Puzzle key={run.index} round={round} run={run} />
    </GameFrame>
  );
}

function Puzzle({ round, run }: { round: TruthRound; run: Run }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const { people, statements, fact } = round;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        {people.map((person, index) => (
          <figure key={person} className="rounded-md bg-tag p-4">
            <figcaption className="body-sm font-semibold text-tag-ink">{person} says</figcaption>
            <blockquote className="title mt-1 text-ink">“{statements[index]}”</blockquote>
          </figure>
        ))}
      </div>
      <p className="title my-5 text-ink">{fact ? `${fact} Who is it?` : "Who lies?"}</p>
      <Options
        options={round.options}
        answer={round.answer}
        chosen={chosen}
        revealed={run.lastCorrect !== null}
        onChoose={(option) => {
          setChosen(option);
          run.submit({
            correct: option === round.answer,
            prompt: [...people.map((person, index) => `${person}: “${statements[index]}”`), fact ?? ""].join(" ").trim(),
            answer: option,
            expected: round.answer,
          });
        }}
      />
      <Feedback run={run}>{round.explanation}</Feedback>
    </>
  );
}
