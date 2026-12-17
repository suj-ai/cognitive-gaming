"use client";

import { useState } from "react";

import { ANALOGIES, type Analogy } from "@/games/analogies/bank";
import { bandFor, deal, pickFresh } from "@/games/questions";
import { Quiz } from "@/games/Quiz";
import type { GameProps } from "@/games/types";

const ROUNDS = 5;

const describe = ({ terms: [a, b, c] }: Pick<Analogy, "terms">) => `${a} is to ${b} as ${c} is to what?`;

export default function Analogies({ level, seen, onFinish }: GameProps) {
  const [questions] = useState(() =>
    pickFresh(ANALOGIES[bandFor(level)], seen, ROUNDS).map((analogy) =>
      deal({ ...analogy, prompt: "Which word completes the second pair?" }),
    ),
  );
  return (
    <Quiz
      questions={questions}
      rule="Work out how the first pair is linked, then match it"
      describe={describe}
      show={(question) => <Matrix terms={question.terms} />}
      onFinish={onFinish}
    />
  );
}

function Matrix({ terms }: Pick<Analogy, "terms">) {
  const [a, b, c] = terms;
  const cell = "flex min-h-16 items-center justify-center rounded-md px-1 py-3 text-center text-sm font-semibold sm:text-lg";
  return (
    <div
      role="img"
      aria-label={describe({ terms })}
      className="mb-6 grid grid-cols-[1fr_auto_1fr] items-center gap-x-2 gap-y-3 sm:gap-x-4"
    >
      <span className={`${cell} bg-tag text-ink`}>{a}</span>
      <span className="body-sm text-ink-muted">is to</span>
      <span className={`${cell} bg-tag text-ink`}>{b}</span>
      <span className={`${cell} bg-tag text-ink`}>{c}</span>
      <span className="body-sm text-ink-muted">is to</span>
      <span className={`${cell} border-2 border-dashed border-violet-300 text-violet-600`}>?</span>
    </div>
  );
}
