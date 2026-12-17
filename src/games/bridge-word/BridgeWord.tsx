"use client";

import type { Bridge } from "@/games/bridge-word/bank";
import { BRIDGE_PROMPT, bridgeKind, explainBridge } from "@/games/bridge-word/puzzle";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask } from "@/games/climb/parts";
import type { GameProps } from "@/games/types";

export default function BridgeWord(game: GameProps) {
  return (
    <Climb
      kind={bridgeKind}
      game={game}
      Board={Board}
      how="One word joins onto the end of all three. Start with the hardest clue, then test your word on the other two."
      summarize={(correct, total) => `Found ${correct} of ${total} bridge words.`}
    />
  );
}

function Board({ spec, run }: BoardProps<Bridge>) {
  return (
    <>
      <ul className="mb-6 grid grid-cols-3 gap-3">
        {spec.clues.map((clue) => (
          <li key={clue} className="flex min-h-20 items-center justify-center rounded-md bg-tag px-1 py-4 text-center text-base font-semibold text-ink sm:text-xl">
            {clue}
          </li>
        ))}
      </ul>
      <Ask
        run={run}
        question={BRIDGE_PROMPT}
        options={[spec.answer, ...spec.wrong]}
        answer={spec.answer}
        described={`Clues: ${spec.clues.join(", ")}.`}
        explanation={explainBridge(spec)}
        hint="Find a word that fits the hardest clue first, then test it on the other two."
        shuffled
      />
    </>
  );
}
