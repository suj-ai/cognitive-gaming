"use client";

import { useState } from "react";

import { Icon } from "@/brand";
import { sorterKind, sorterPlan, type SorterSpec } from "@/games/claim-sorter/puzzle";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Scene } from "@/games/climb/parts";
import { Feedback } from "@/games/GameFrame";
import { CHOICE } from "@/games/Options";
import type { GameProps } from "@/games/types";

export default function ClaimSorter(game: GameProps) {
  return (
    <Climb
      kind={sorterKind}
      game={game}
      Board={Board}
      how="Sentences come one at a time. Choose the group each one belongs to. You need them all right to climb."
      summarize={(correct, total) => `Sorted ${correct} of ${total} sets without a mistake.`}
    />
  );
}

function Board({ spec, level, run }: BoardProps<SorterSpec>) {
  const [given, setGiven] = useState<string[]>([]);
  const { bins } = sorterPlan(level);
  const { items } = spec;
  const revealed = run.lastCorrect !== null;
  const current = items[given.length];

  const sort = (bin: string) => {
    const next = [...given, bin];
    setGiven(next);
    if (next.length < items.length) return;
    const right = items.filter((item, index) => item.bin === next[index]).length;
    run.submit({
      correct: right === items.length,
      credit: right / items.length,
      prompt: `${spec.about} ${items.map((item, index) => `${index + 1}. ${item.text}`).join(" ")}`.slice(0, 2000),
      answer: next.join(", "),
      expected: items.map((item) => item.bin).join(", "),
    });
  };

  return (
    <>
      <Scene title={spec.title} story={spec.about} />
      {current && !revealed ? (
        <>
          <p className="body-sm text-ink-muted">
            Sentence {given.length + 1} of {items.length}
          </p>
          <blockquote aria-live="polite" className="heading-sm my-4 rounded-md bg-tag px-5 py-5 text-ink">
            {current.text}
          </blockquote>
          <div className={`grid gap-3 ${bins.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
            {bins.map((bin) => (
              <button key={bin} type="button" className={`${CHOICE} font-semibold`} onClick={() => sort(bin)}>
                {bin}
              </button>
            ))}
          </div>
        </>
      ) : (
        <ol className="space-y-3">
          {items.map((item, index) => {
            const right = item.bin === given[index];
            return (
              <li key={item.text} className={`flex gap-3 rounded-md border-2 px-4 py-3 text-ink ${right ? "border-success bg-success-tint" : "border-risk bg-risk-tint"}`}>
                <span className={`shrink-0 ${right ? "text-success" : "text-risk"}`}>
                  <Icon name={right ? "check" : "close"} size={20} label={right ? "Right" : "Wrong"} />
                </span>
                <span>
                  {item.text}
                  <span className="body-sm mt-1 block">
                    <strong className="font-semibold">{item.bin}.</strong> {item.why}
                    {right ? "" : ` You chose ${given[index]}.`}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      )}
      <Feedback run={run} title={run.lastCorrect ? "All sorted!" : "Some are in the wrong group"}>
        {run.lastCorrect ? "Every sentence is where it belongs." : "Read the reasons above before you go on."}
      </Feedback>
    </>
  );
}
