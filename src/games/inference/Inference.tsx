"use client";

import { useState } from "react";

import { PASSAGES } from "@/games/inference/bank";
import { bandFor, deal, pickFresh } from "@/games/questions";
import { Quiz } from "@/games/Quiz";
import type { GameProps } from "@/games/types";

const ROUNDS = 4;

export default function Inference({ level, seen, onFinish }: GameProps) {
  const [questions] = useState(() => pickFresh(PASSAGES[bandFor(level)], seen, ROUNDS).map((passage) => deal(passage)));
  return (
    <Quiz
      questions={questions}
      rule="Use only what the passage says"
      describe={({ passage, prompt }) => `${passage} ${prompt}`}
      show={({ passage }) => (
        <blockquote className="body-lg mb-6 rounded-md bg-tag px-5 py-4 text-ink">{passage}</blockquote>
      )}
      onFinish={onFinish}
    />
  );
}
