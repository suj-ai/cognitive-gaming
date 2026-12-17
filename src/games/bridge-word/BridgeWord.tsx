"use client";

import { useState } from "react";

import { BRIDGES, type Bridge } from "@/games/bridge-word/bank";
import { bandFor, deal, pickFresh, type Question } from "@/games/questions";
import { Quiz } from "@/games/Quiz";
import type { GameProps } from "@/games/types";

const ROUNDS = 5;

const toQuestion = ({ joined, ...bridge }: Bridge): Question & Pick<Bridge, "clues"> => ({
  ...bridge,
  prompt: "Which one word joins onto the end of all three?",
  hint: "Find a word that fits the hardest clue first, then test it on the other two.",
  explanation: `The word is ${bridge.answer}: ${joined}.`,
});

export default function BridgeWord({ level, seen, onFinish }: GameProps) {
  const [questions] = useState(() =>
    pickFresh(BRIDGES[bandFor(level)], seen, ROUNDS).map((bridge) => deal(toQuestion(bridge))),
  );
  return (
    <Quiz
      questions={questions}
      rule="Find the word that links all three"
      describe={({ clues }) => `Which word joins onto ${clues.join(", ")}?`}
      show={({ clues }) => (
        <ul className="mb-6 grid grid-cols-3 gap-3">
          {clues.map((clue) => (
            <li
              key={clue}
              className="flex min-h-20 items-center justify-center rounded-md bg-tag px-1 py-4 text-center text-base font-semibold text-ink sm:text-xl"
            >
              {clue}
            </li>
          ))}
        </ul>
      )}
      onFinish={onFinish}
    />
  );
}
