"use client";

import { tokens } from "@/brand";
import { balanceAnswer, balanceKind, balanceOptions, scaleText, type BalanceSpec, type Scale, type Side } from "@/games/balance-lab/puzzle";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask, Scene } from "@/games/climb/parts";
import type { Shape } from "@/games/mission/rules";
import { ShapeArt } from "@/games/mission/ShapeArt";
import type { GameProps } from "@/games/types";

/** One color for each shape in a puzzle, so they are easy to tell apart. */
const COLORS = ["violet", "orange", "teal", "navy"] as const;

export default function BalanceLab(game: GameProps) {
  return (
    <Climb
      kind={balanceKind}
      game={game}
      Board={Board}
      how="Every scale is level, so both sides weigh the same. The same shape always weighs the same. Work out what one shape weighs."
      summarize={(correct, total) => `Weighed ${correct} of ${total} shapes correctly.`}
    />
  );
}

function Pan({ side, kinds }: { side: Side; kinds: Shape[] }) {
  return (
    <div className="flex min-h-16 flex-1 flex-wrap items-end justify-center gap-1 border-b-4 border-violet-300 px-1 pb-2">
      {side.shapes.map((shape, index) => (
        <ShapeArt key={index} item={{ shape, color: COLORS[kinds.indexOf(shape)], pattern: "plain" }} className="h-9 w-9 sm:h-11 sm:w-11" />
      ))}
      {side.kilos > 0 ? <span className="title flex h-10 items-center rounded-sm bg-charcoal px-3 text-on-violet">{side.kilos} kg</span> : null}
    </div>
  );
}

function ScaleArt({ scale, kinds }: { scale: Scale; kinds: Shape[] }) {
  return (
    <figure aria-label={scaleText(scale)} className="rounded-md bg-tag p-4">
      <div className="flex items-end gap-6">
        <Pan side={scale.left} kinds={kinds} />
        <Pan side={scale.right} kinds={kinds} />
      </div>
      <svg viewBox="0 0 100 18" aria-hidden className="mx-auto h-8 w-full">
        <rect x="22" y="0" width="56" height="2.5" rx="1.25" fill={tokens.charcoal} />
        <path d="M50 1 57 17H43z" fill={tokens.charcoal} />
      </svg>
    </figure>
  );
}

function Board({ spec, run }: BoardProps<BalanceSpec>) {
  const kinds = spec.weights.map((entry) => entry.shape);
  const answer = balanceAnswer(spec);
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <div className={`mb-6 grid gap-3 ${spec.scales.length > 1 ? "md:grid-cols-2" : ""}`}>
        {spec.scales.map((scale) => (
          <ScaleArt key={scaleText(scale)} scale={scale} kinds={kinds} />
        ))}
      </div>
      <Ask
        run={run}
        question={`How many kilograms does one ${spec.ask} weigh?`}
        options={balanceOptions(spec)}
        answer={String(answer)}
        described={`Scales: ${spec.scales.map(scaleText).join("; ")}.`}
        explanation={`${spec.weights.map(({ shape, kilos }) => `One ${shape} weighs ${kilos} kg`).join(", ")}. Put these into each scale to see that both sides match.`}
      />
    </>
  );
}
