"use client";

import { useState } from "react";

import { Button } from "@/brand";
import { useClimb } from "@/games/climb/useClimb";
import { Feedback, GameFrame } from "@/games/GameFrame";
import { Options } from "@/games/Options";
import { buildSecretRound, type SecretRound } from "@/games/secret-keeper/puzzle";
import type { GameProps } from "@/games/types";
import type { Run } from "@/games/useRun";

const ROUNDS = 6;

export default function SecretKeeper({ level, onFinish }: GameProps) {
  const { run, round } = useClimb({
    total: ROUNDS,
    start: level,
    first: () => buildSecretRound(level),
    make: buildSecretRound,
    onFinish,
    summarize: (correct) => `Knew what people believed in ${correct} of ${ROUNDS} stories.`,
  });
  return (
    <GameFrame run={run} rule="People only know what they saw or were told">
      <Story key={run.index} round={round} run={run} />
    </GameFrame>
  );
}

function Story({ round, run }: { round: SecretRound; run: Run }) {
  const [step, setStep] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const { steps } = round;

  if (step < steps.length) {
    const last = step + 1 === steps.length;
    return (
      <div className="flex min-h-64 flex-col items-center justify-center gap-6 text-center">
        <p className="body-sm text-ink-muted">
          Part {step + 1} of {steps.length}. You cannot go back.
        </p>
        <p aria-live="polite" className="heading-sm max-w-xl text-ink">
          {steps[step]}
        </p>
        <Button
          key={step}
          autoFocus
          onClick={() => {
            if (last) run.startClock();
            setStep(step + 1);
          }}
        >
          {last ? "I Am Ready" : "Then What?"}
        </Button>
      </div>
    );
  }

  return (
    <>
      <p className="title mb-4 text-ink">{round.question}</p>
      <Options
        options={round.options}
        answer={round.answer}
        chosen={chosen}
        revealed={run.lastCorrect !== null}
        onChoose={(option) => {
          setChosen(option);
          run.submit({
            correct: option === round.answer,
            prompt: `${steps.join(" ")} ${round.question}`,
            answer: option,
            expected: round.answer,
          });
        }}
      />
      <Feedback run={run}>{round.explanation}</Feedback>
      {run.lastCorrect !== null ? (
        <ol className="body-sm mt-5 list-decimal space-y-1 pl-5 text-ink-secondary">
          {steps.map((text, index) => (
            <li key={index}>{text}</li>
          ))}
        </ol>
      ) : null}
    </>
  );
}
