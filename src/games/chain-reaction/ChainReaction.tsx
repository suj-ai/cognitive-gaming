"use client";

import { Icon } from "@/brand";
import { chainKind, chainOutcome, chainPlan, explainChain, linkText, OUTCOMES, type ChainSpec } from "@/games/chain-reaction/puzzle";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask, Scene } from "@/games/climb/parts";
import type { GameProps } from "@/games/types";

export default function ChainReaction(game: GameProps) {
  return (
    <Climb
      kind={chainKind}
      game={game}
      Board={Board}
      how="Each card says how one thing pushes another. One thing changes. Follow every path of cards to see what happens at the end. A path only runs in the direction of its arrow."
      summarize={(correct, total) => `Followed ${correct} of ${total} systems to the end.`}
    />
  );
}

function Board({ spec, level, run }: BoardProps<ChainSpec>) {
  const { things, links, push, ask } = spec;
  // Answers stay in the same order, and only appear once they are possible.
  const options = OUTCOMES.filter((outcome) => chainPlan(level).outcomes.includes(outcome));
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <ul className="mb-6 grid gap-3 sm:grid-cols-2">
        {links.map((link) => (
          <li key={`${link.from} ${link.to}`} aria-label={linkText(spec, link)} className="flex items-center gap-3 rounded-md bg-tag px-4 py-3 text-ink">
            <span aria-hidden className="flex-1 text-right">
              More <strong className="font-semibold">{things[link.from]}</strong>
            </span>
            <span aria-hidden className="text-violet-600">
              <Icon name="arrow" size={20} />
            </span>
            <span aria-hidden className="flex-1">
              <span className={`rounded-pill px-2 py-0.5 text-sm font-semibold ${link.effect === "same" ? "bg-success-tint text-success" : "bg-attention-tint text-attention"}`}>{link.effect === "same" ? "more" : "less"}</span>{" "}
              <strong className="font-semibold">{things[link.to]}</strong>
            </span>
          </li>
        ))}
      </ul>
      <Ask
        run={run}
        question={`There is ${push.way === "up" ? "more" : "less"} ${things[push.thing]}. What happens to ${things[ask]}?`}
        options={options}
        answer={chainOutcome(spec)}
        described={links.map((link) => linkText(spec, link)).join(" ")}
        explanation={explainChain(spec)}
        detail={{ things: things.length }}
      />
    </>
  );
}
