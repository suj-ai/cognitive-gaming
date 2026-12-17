"use client";

import { useState } from "react";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Feedback } from "@/games/GameFrame";
import { CHOICE, Options } from "@/games/Options";
import type { Question } from "@/games/questions";
import { shuffle } from "@/games/random";
import { sureKind } from "@/games/sure-or-not/kind";
import { CONFIDENCE_LEVELS, scoreConfidence } from "@/games/sure-or-not/puzzle";
import type { GameProps } from "@/games/types";

type Confidence = (typeof CONFIDENCE_LEVELS)[number];

export default function SureOrNot(game: GameProps) {
  return (
    <Climb
      kind={sureKind}
      game={game}
      Board={Board}
      how="Answer, then say how sure you are. Knowing when you are guessing scores well. Certain and wrong costs the most."
      summarize={(correct, total) => `${correct} of ${total} right.`}
    />
  );
}

function Board({ spec: question, run }: BoardProps<Question>) {
  const [options] = useState(() => shuffle(Math.random, [question.answer, ...question.wrong]));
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
      detail: { confidence: next.label },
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
        options={options}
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
