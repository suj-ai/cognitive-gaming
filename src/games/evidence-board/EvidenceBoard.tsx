"use client";

import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask, Scene } from "@/games/climb/parts";
import { evidenceKind, TASK_PROMPT, type EvidenceSpec } from "@/games/evidence-board/puzzle";
import type { GameProps } from "@/games/types";

export default function EvidenceBoard(game: GameProps) {
  return (
    <Climb
      kind={evidenceKind}
      game={game}
      Board={Board}
      how="Read a claim and the study behind it. Ask what else could explain the result, then choose the option that matters most to the claim."
      summarize={(correct, total) => `Judged ${correct} of ${total} claims correctly.`}
    />
  );
}

function Board({ spec, run }: BoardProps<EvidenceSpec>) {
  return (
    <>
      <Scene title={spec.title} />
      <dl className="mb-6 space-y-3">
        <div className="rounded-md bg-pill-ground px-5 py-4">
          <dt className="label text-violet-600">The claim</dt>
          <dd className="title mt-1 text-ink">{spec.claim}</dd>
        </div>
        <div className="rounded-md bg-tag px-5 py-4">
          <dt className="label text-tag-ink">The study</dt>
          <dd className="body mt-1 text-ink">{spec.study}</dd>
        </div>
      </dl>
      <Ask
        run={run}
        question={TASK_PROMPT[spec.task]}
        options={[spec.answer, ...spec.wrong]}
        answer={spec.answer}
        described={`Claim: ${spec.claim} Study: ${spec.study}`}
        explanation={spec.explanation}
        hint={spec.hint}
        shuffled
        detail={{ task: spec.task }}
      />
    </>
  );
}
