"use client";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask, Scene } from "@/games/climb/parts";
import { bestPlan, explainForesight, foresightKind, foresightQuestion, type ForesightSpec } from "@/games/plan-ahead/puzzle";
import type { GameProps } from "@/games/types";

export default function PlanAhead(game: GameProps) {
  return (
    <Climb
      kind={foresightKind}
      game={game}
      Board={Board}
      how="Nobody knows what will happen, but you know the chances. Multiply each result by its chance and add them up to get a plan's average. The biggest number is often a trap."
      summarize={(correct, total) => `Chose the best plan ${correct} of ${total} times.`}
    />
  );
}

function Board({ spec, run }: BoardProps<ForesightSpec>) {
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        {spec.plans.map((plan) => (
          <table key={plan.name} className="w-full rounded-md bg-tag text-left text-ink">
            <caption className="title px-4 pb-1 text-left text-ink">{plan.name}</caption>
            <thead className="body-sm text-ink-secondary">
              <tr>
                <th scope="col" className="px-4 pt-2 font-semibold">What happens</th>
                <th scope="col" className="px-2 pt-2 text-right font-semibold">Chance</th>
                <th scope="col" className="px-4 pt-2 text-right font-semibold">Result</th>
              </tr>
            </thead>
            <tbody>
              {plan.outcomes.map((outcome) => (
                <tr key={outcome.label}>
                  <td className="px-4 py-1.5">{outcome.label}</td>
                  <td className="px-2 py-1.5 text-right">{outcome.chance}%</td>
                  <td className="px-4 py-1.5 text-right font-semibold">{outcome.gain < 0 ? `−${-outcome.gain}` : outcome.gain}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ))}
      </div>
      <Ask
        run={run}
        question={foresightQuestion(spec)}
        options={spec.plans.map((plan) => plan.name)}
        answer={bestPlan(spec).name}
        described={spec.plans.map((plan) => `${plan.name}: ${plan.outcomes.map((outcome) => `${outcome.label} ${outcome.chance}% ${outcome.gain}`).join(", ")}.`).join(" ")}
        explanation={explainForesight(spec)}
        detail={{ ask: spec.ask }}
      />
    </>
  );
}
