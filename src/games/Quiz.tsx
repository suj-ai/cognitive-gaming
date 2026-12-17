"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/brand";
import { Feedback, GameFrame } from "@/games/GameFrame";
import { Options } from "@/games/Options";
import type { Dealt, Question } from "@/games/questions";
import type { GameProps } from "@/games/types";
import { useRun, type Run } from "@/games/useRun";

/** A game made of multiple-choice questions from a bank. */
export function Quiz<T extends Question>({
  questions,
  rule,
  show,
  describe = (question) => question.prompt,
  onFinish,
}: {
  questions: Dealt<T>[];
  rule: string;
  /** What goes above the question, such as a passage or clues. */
  show?: (question: Dealt<T>) => ReactNode;
  /** The whole question in words, for the saved answers. */
  describe?: (question: Dealt<T>) => string;
  onFinish: GameProps["onFinish"];
}) {
  const run = useRun({
    total: questions.length,
    onFinish,
    summarize: (correct) => `Answered ${correct} of ${questions.length} questions correctly.`,
  });
  const question = questions[run.index];
  return (
    <GameFrame run={run} rule={rule}>
      {show?.(question)}
      <Round key={run.index} question={question} description={describe(question)} run={run} />
    </GameFrame>
  );
}

function Round({ question, description, run }: { question: Dealt; description: string; run: Run }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [hinted, setHinted] = useState(false);
  const revealed = run.lastCorrect !== null;
  return (
    <>
      <p className="title mb-4 text-ink">{question.prompt}</p>
      <Options
        options={question.options}
        answer={question.answer}
        chosen={chosen}
        revealed={revealed}
        onChoose={(option) => {
          setChosen(option);
          run.submit({
            correct: option === question.answer,
            prompt: description,
            answer: option,
            expected: question.answer,
            detail: { question: question.id, hinted },
          });
        }}
      />
      {hinted ? (
        <p role="status" className="body-sm mt-4 rounded-sm bg-tag px-4 py-3 text-ink">
          {question.hint}
        </p>
      ) : question.hint && !revealed ? (
        <Button variant="charcoal" className="mt-5 mb-1" onClick={() => setHinted(true)}>
          Show a Hint
        </Button>
      ) : null}
      <Feedback run={run}>{question.explanation}</Feedback>
    </>
  );
}
