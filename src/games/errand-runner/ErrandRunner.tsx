"use client";

import { useEffect, useEffectEvent, useState } from "react";

import { Button, Icon } from "@/brand";
import { buildErrandRun, ERRAND_ACTIONS, ERRAND_CUES, type ErrandRun } from "@/games/errand-runner/puzzle";
import { GameFrame } from "@/games/GameFrame";
import { CHOICE } from "@/games/Options";
import type { GameProps } from "@/games/types";
import { useRun } from "@/games/useRun";

const FLASH_MS = 420;

type Answer = ErrandRun["cards"][number]["expected"];

const nameOf = (answer: Answer) =>
  answer === "big" ? "Bigger" : answer === "small" ? "Smaller" : ERRAND_ACTIONS[answer];

export default function ErrandRunner({ level, onFinish }: GameProps) {
  const [game] = useState(() => buildErrandRun(level));
  const [started, setStarted] = useState(false);
  const { cards, errands } = game;
  const errandCards = cards.filter((card) => typeof card.expected === "number").length;
  const sortingCards = cards.length - errandCards;

  const run = useRun({
    total: cards.length,
    onFinish,
    summarize: (_, trials) => {
      const done = (errand: boolean) =>
        trials.filter((trial) => trial.correct && trial.detail?.errand === errand).length;
      return `Remembered ${done(true)} of ${errandCards} errands while sorting ${done(false)} of ${sortingCards} words.`;
    },
  });
  const card = cards[run.index];
  const answered = run.lastCorrect !== null;
  const choices: Answer[] = ["big", "small", ...errands.map((_, index) => index)];

  const answer = (value: Answer | null) => {
    const errand = typeof card.expected === "number";
    const correct = value === card.expected;
    run.submit({
      correct,
      timedOut: value === null,
      // Errands are worth half the marks, so sorting well while forgetting them cannot pass.
      credit: correct ? cards.length / 2 / (errand ? errandCards : sortingCards) : 0,
      prompt: card.word,
      answer: value === null ? "No answer" : nameOf(value),
      expected: nameOf(card.expected),
      detail: { errand },
    });
  };

  const timeUp = useEffectEvent(() => answer(null));
  const nextCard = useEffectEvent(() => run.next());
  const pressKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
    const choice = choices[Number(event.key) - 1];
    if (choice !== undefined) answer(choice);
  });

  useEffect(() => {
    if (!started) return;
    const timer = answered
      ? window.setTimeout(() => nextCard(), FLASH_MS)
      : window.setTimeout(() => timeUp(), game.timeLimitMs);
    return () => window.clearTimeout(timer);
  }, [answered, game.timeLimitMs, run.index, started]);

  useEffect(() => {
    if (!started) return;
    const onKey = (event: KeyboardEvent) => pressKey(event);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started]);

  if (!started) {
    return (
      <section className="rounded-xl bg-card p-5 text-center shadow-card sm:p-8">
        <p className="body text-ink-secondary">
          Your job is to say whether each thing is bigger or smaller than a school bag.
        </p>
        <h2 className="heading-sm mt-6 text-ink">
          {errands.length === 1 ? "One Errand to Remember" : `${errands.length} Errands to Remember`}
        </h2>
        <ul className="mx-auto mt-4 max-w-lg space-y-3">
          {errands.map((category, index) => (
            <li key={category} className="body rounded-md bg-tag px-5 py-4 text-ink">
              When you see <strong>{ERRAND_CUES[category]}</strong>, do not sort it. Choose{" "}
              <strong>{ERRAND_ACTIONS[index]}</strong>.
            </li>
          ))}
        </ul>
        <p className="body-sm my-5 text-ink-muted">
          You will not see this list again. Each word waits about {Math.round(game.timeLimitMs / 1000)} seconds.
        </p>
        <Button
          autoFocus
          onClick={() => {
            run.startClock();
            setStarted(true);
          }}
        >
          I Will Remember
        </Button>
      </section>
    );
  }

  const tone = !answered
    ? "border-line bg-wash"
    : run.lastCorrect
      ? "border-success bg-success-tint text-success"
      : "border-risk bg-risk-tint text-risk";
  return (
    <GameFrame run={run} rule="Bigger or smaller than a school bag?">
      <div className="mx-auto max-w-md">
        <div className={`flex h-36 items-center justify-center gap-4 rounded-md border-2 ${tone}`}>
          <span aria-live="assertive" className="heading-md text-ink">
            {card.word}
          </span>
          {answered ? (
            <Icon name={run.lastCorrect ? "check" : "close"} size={28} label={run.lastCorrect ? "Right" : "Wrong"} />
          ) : null}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {choices.map((choice, index) => (
            <button
              key={choice}
              type="button"
              disabled={answered}
              onClick={() => answer(choice)}
              className={`${CHOICE} font-semibold ${choices.length % 2 === 1 && index === 2 ? "col-span-2" : ""}`}
            >
              {nameOf(choice)}
            </button>
          ))}
        </div>
        <p className="body-sm mt-4 hidden text-center text-ink-muted sm:block">
          Keys 1 to {choices.length} work too, in the same order.
        </p>
      </div>
    </GameFrame>
  );
}
