"use client";

import { useState, type ReactNode } from "react";

import { Icon } from "@/brand";
import { Feedback } from "@/games/GameFrame";
import type { Run } from "@/games/useRun";

export type Picture = { name: string; art: ReactNode };

/** How a picture button looks before and after the answer. */
export const pictureTone = (revealed: boolean, isAnswer: boolean, isChosen: boolean) =>
  revealed && isAnswer
    ? "border-success bg-success-tint"
    : revealed && isChosen
      ? "border-risk bg-risk-tint"
      : "border-line bg-card enabled:hover:border-violet-600 enabled:hover:bg-violet-100";

/** Answer buttons with pictures, for students who do not read yet. */
export function PictureOptions({
  run,
  question,
  options,
  answer,
  described,
  explanation,
  wide = false,
}: {
  run: Run;
  question: string;
  options: Picture[];
  /** The name of the right picture. */
  answer: string;
  described: string;
  explanation: ReactNode;
  /** More pictures in a row, for a long list. */
  wide?: boolean;
}) {
  const [chosen, setChosen] = useState<string | null>(null);
  const revealed = run.lastCorrect !== null;
  return (
    <>
      <p className="title mb-4 text-ink">{question}</p>
      <div className={`grid gap-3 ${wide ? "grid-cols-3 sm:grid-cols-4" : "grid-cols-2 sm:grid-cols-4"}`}>
        {options.map(({ name, art }) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={name === chosen}
            disabled={revealed}
            onClick={() => {
              setChosen(name);
              run.submit({ correct: name === answer, prompt: `${described} ${question}`.slice(0, 2000), answer: name, expected: answer });
            }}
            className={`relative flex min-h-24 items-center justify-center rounded-md border-2 p-3 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${pictureTone(revealed, name === answer, name === chosen)}`}
          >
            {art}
            {revealed && (name === answer || name === chosen) ? (
              <span className={`absolute right-2 top-2 ${name === answer ? "text-success" : "text-risk"}`}>
                <Icon name={name === answer ? "check" : "close"} size={20} label={name === answer ? "Right answer" : "Your answer"} />
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <Feedback run={run}>{explanation}</Feedback>
    </>
  );
}
