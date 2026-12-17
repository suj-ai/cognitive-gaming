"use client";

import { useState } from "react";

import { Feedback, GameFrame } from "@/games/GameFrame";
import { CHOICE, Options } from "@/games/Options";
import { bandFor, deal, pickFresh, type Dealt } from "@/games/questions";
import { FACTS } from "@/games/sure-or-not/bank";
import { CONFIDENCE_LEVELS, scoreConfidence } from "@/games/sure-or-not/puzzle";
import type { GameProps } from "@/games/types";
import { useRun, type Run } from "@/games/useRun";

const ROUNDS = 6;
type Confidence = (typeof CONFIDENCE_LEVELS)[number];

export default function SureOrNot({ level, seen, onFinish }: GameProps) {
  const [questions] = useState(() => pickFresh(FACTS[bandFor(level)], seen, ROUNDS).map((fact) => deal(fact)));
  const run = useRun({
    total: questions.length,
    onFinish,
    summarize: (correct, trials) => {
      const certain = trials.filter((trial) => trial.detail?.confidence === "Certain");
      const right = certain.filter((trial) => trial.correct).length;
      return `${correct} of ${questions.length} right. ${
        certain.length === 0
          ? "You were never certain."
          : `When certain, you were right ${right} of ${certain.length} times.`
      }`;
    },
  });
  return (
    <GameFrame run={run} rule="Answer, then say how sure you are. Certain and wrong costs the most">
      <Round key={run.index} question={questions[run.index]} run={run} />
    </GameFrame>
  );
}

function Round({ question, run }: { question: Dealt; run: Run }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<Confidence | null>(null);
  const correct = chosen === question.answer;

  const finish = (next: Confidence) => {
    if (chosen === null) return;
    setConfidence(next);
    run.submit({
      correct,
      credit: scoreConfidence(correct, next.value),
      prompt: question.prompt,
      answer: chosen,
      expected: question.answer,
      detail: { question: question.id, confidence: next.label },
    });
  };

  const title = {
    Certain: correct ? "Certain, and right!" : "Certain, but wrong",
    "Fairly Sure": correct ? "Right, and fairly sure" : "Wrong, but you left room for doubt",
    "Just Guessing": correct ? "Right. You knew more than you thought" : "Wrong, but you knew it was a guess",
  }[confidence?.label ?? "Certain"];

  return (
    <>
      <p className="title mb-4 text-ink">{question.prompt}</p>
      <Options
        options={question.options}
        answer={question.answer}
        chosen={chosen}
        revealed={run.lastCorrect !== null}
        onChoose={setChosen}
      />
      {run.lastCorrect === null ? (
        <fieldset disabled={chosen === null} className="mt-6 disabled:opacity-50">
          <legend className="body mb-3 font-semibold text-ink">
            {chosen === null ? "Choose an answer first" : "How sure are you?"}
          </legend>
          <div className="grid grid-cols-3 gap-3">
            {CONFIDENCE_LEVELS.map((level) => (
              <button key={level.label} type="button" onClick={() => finish(level)} className={`${CHOICE} text-sm font-semibold`}>
                {level.label}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <Feedback run={run} title={title}>
        {question.explanation}
      </Feedback>
    </>
  );
}
