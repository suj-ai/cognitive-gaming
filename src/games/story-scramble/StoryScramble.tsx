"use client";

import { useState } from "react";

import { Button, Icon } from "@/brand";
import { Feedback, GameFrame } from "@/games/GameFrame";
import { CHOICE } from "@/games/Options";
import { pickFresh } from "@/games/questions";
import { STORIES, type Story } from "@/games/story-scramble/bank";
import { scoreOrder, scrambleOrder, storyLength } from "@/games/story-scramble/puzzle";
import type { GameProps } from "@/games/types";
import { useRun, type Run } from "@/games/useRun";

const ROUNDS = 4;

type Round = { story: Story; order: number[] };

export default function StoryScramble({ level, seen, onFinish }: GameProps) {
  const [rounds] = useState(() =>
    pickFresh(STORIES, seen, ROUNDS).map((story): Round => ({ story, order: scrambleOrder(storyLength(level)) })),
  );
  const run = useRun({
    total: rounds.length,
    onFinish,
    summarize: (correct) => `Put ${correct} of ${rounds.length} stories in perfect order.`,
  });
  return (
    <GameFrame run={run} rule="Tap the events in the order they happened">
      <Puzzle key={run.index} round={rounds[run.index]} run={run} />
    </GameFrame>
  );
}

function Puzzle({ round: { story, order }, run }: { round: Round; run: Run }) {
  const [placed, setPlaced] = useState<number[]>([]);
  const revealed = run.lastCorrect !== null;
  const waiting = order.filter((event) => !placed.includes(event));

  const check = () => {
    const share = scoreOrder(placed);
    run.submit({
      correct: share === 1,
      credit: share,
      prompt: story.title,
      answer: placed.map((event) => event + 1).join(", "),
      expected: order.map((_, index) => index + 1).join(", "),
      detail: { question: story.id },
    });
  };

  return (
    <>
      <h2 className="heading-sm text-ink">{story.title}</h2>
      <div className="mt-4 grid gap-6 md:grid-cols-2">
        {waiting.length > 0 ? (
          <div>
            <p className="body-sm mb-3 font-semibold text-ink-secondary">What happens next?</p>
            <ul className="space-y-3">
              {waiting.map((event) => (
                <li key={event}>
                  <button
                    type="button"
                    onClick={() => setPlaced([...placed, event])}
                    className={`w-full text-left ${CHOICE}`}
                  >
                    {story.events[event]}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className={waiting.length > 0 ? "" : "md:col-span-2"}>
          <p className="body-sm mb-3 font-semibold text-ink-secondary">
            {revealed || placed.length === 0 ? "Your story" : "Your story. Tap an event to take it out"}
          </p>
          <ol className="space-y-3">
            {placed.map((event, position) => {
              const right = event === position;
              return (
                <li key={event}>
                  <button
                    type="button"
                    disabled={revealed}
                    onClick={() => setPlaced(placed.filter((entry) => entry !== event))}
                    className={`flex min-h-12 w-full items-start gap-3 rounded-md border-2 px-4 py-3 text-left text-ink focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${
                      !revealed
                        ? "border-violet-300 bg-violet-100"
                        : right
                          ? "border-success bg-success-tint"
                          : "border-risk bg-risk-tint"
                    }`}
                  >
                    <span className="font-semibold">{position + 1}.</span>
                    <span className="flex-1">{story.events[event]}</span>
                    {revealed ? (
                      <span className={`shrink-0 ${right ? "text-success" : "text-risk"}`}>
                        <Icon name={right ? "check" : "close"} size={20} label={right ? "Right place" : "Wrong place"} />
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ol>
          {waiting.length === 0 && !revealed ? (
            <Button className="mt-5 mb-1" onClick={check}>
              Check My Story
            </Button>
          ) : null}
        </div>
      </div>
      <Feedback run={run} title={run.lastCorrect ? "Perfect order!" : "Not quite this story"}>
        {run.lastCorrect
          ? "Every event leads to the next."
          : `It goes: ${order.map((_, index) => story.events[index]).join(" ")}`}
      </Feedback>
    </>
  );
}
