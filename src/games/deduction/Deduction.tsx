"use client";

import { useState } from "react";

import { DEDUCTIONS } from "@/games/deduction/bank";
import { buildOrderingQuestion, type ClueQuestion } from "@/games/deduction/puzzle";
import { bandFor, deal, pickFresh } from "@/games/questions";
import { Quiz } from "@/games/Quiz";
import { shuffle } from "@/games/random";
import type { GameProps } from "@/games/types";

const FROM_BANK = 3;

export default function Deduction({ level, seen, onFinish }: GameProps) {
  const [questions] = useState(() => {
    const picked: ClueQuestion[] = [
      ...pickFresh(DEDUCTIONS[bandFor(level)], seen, FROM_BANK),
      buildOrderingQuestion(level),
      buildOrderingQuestion(level),
    ];
    return shuffle(Math.random, picked).map((question) => deal(question));
  });
  return (
    <Quiz
      questions={questions}
      rule="Use every clue. Only one answer fits"
      describe={({ clues = [], prompt }) => [...clues, prompt].join(" ")}
      show={({ clues }) =>
        clues ? (
          <ul className="mb-6 space-y-2">
            {clues.map((clue) => (
              <li key={clue} className="body rounded-sm bg-tag px-4 py-2 text-ink">
                {clue}
              </li>
            ))}
          </ul>
        ) : null
      }
      onFinish={onFinish}
    />
  );
}
