"use client";

import { useState, type ReactNode } from "react";

import { Button } from "@/brand";
import { Feedback } from "@/games/GameFrame";
import { Options } from "@/games/Options";
import { shuffle } from "@/games/random";
import type { Run } from "@/games/useRun";

/** The name and the one-line story of a puzzle. */
export function Scene({ title, story }: { title: string; story?: string }) {
  return (
    <div className="mb-5">
      <h2 className="heading-sm text-ink">{title}</h2>
      {story ? <p className="body mt-1 text-ink-secondary">{story}</p> : null}
    </div>
  );
}

/** A question with answer buttons, the reason afterwards, and a hint if there is one. */
export function Ask({
  run,
  question,
  options,
  answer,
  described,
  explanation,
  hint,
  shuffled = false,
  detail,
}: {
  run: Run;
  question: string;
  options: string[];
  answer: string;
  /** The whole puzzle in words, for the saved answers. */
  described: string;
  explanation: ReactNode;
  hint?: string;
  /** True to mix the options. Leave it out when their order means something. */
  shuffled?: boolean;
  detail?: Record<string, string | number | boolean>;
}) {
  const [shown] = useState(() => (shuffled ? shuffle(Math.random, options) : options));
  const [chosen, setChosen] = useState<string | null>(null);
  const [hinted, setHinted] = useState(false);
  const revealed = run.lastCorrect !== null;
  return (
    <>
      <p className="title mb-4 text-ink">{question}</p>
      <Options
        options={shown}
        answer={answer}
        chosen={chosen}
        revealed={revealed}
        onChoose={(option) => {
          setChosen(option);
          run.submit({
            correct: option === answer,
            prompt: `${described} ${question}`.trim().slice(0, 2000),
            answer: option.slice(0, 500),
            expected: answer.slice(0, 500),
            detail: { ...detail, hinted },
          });
        }}
      />
      {hinted ? (
        <p role="status" className="body-sm mt-4 rounded-sm bg-tag px-4 py-3 text-ink">
          {hint}
        </p>
      ) : hint && !revealed ? (
        <Button variant="charcoal" className="mt-5 mb-1" onClick={() => setHinted(true)}>
          Show a Hint
        </Button>
      ) : null}
      <Feedback run={run}>{explanation}</Feedback>
    </>
  );
}
