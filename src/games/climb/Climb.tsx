"use client";

import { useEffect, useEffectEvent, useRef, useState, type ComponentType } from "react";

import { Button, DotsLoader, PetalLoader, SkillTag } from "@/brand";
import { callAi } from "@/games/callAi";
import type { PuzzleKind } from "@/games/climb/kind";
import { Supply, writtenBefore, type Dealt, type Written } from "@/games/climb/supply";
import { useClimb } from "@/games/climb/useClimb";
import { GameFrame, LevelLadder } from "@/games/GameFrame";
import { ReadAloud, READS_ALOUD_TO } from "@/games/ReadAloud";
import type { GameProps } from "@/games/types";
import type { Run } from "@/games/useRun";
import type { PuzzlesRequest } from "@/lib/ai/schemas";
import { CLIMB_STREAK, MAX_LEVEL, perfectClimb, withinMission } from "@/lib/training/progression";
import type { Grade } from "@/lib/training/types";

/** Claude writes and checks a few puzzles in one go, which takes longer than a hint. */
const WRITE_MS = 40_000;
/** After wrong answers the level strays from the planned climb, so ask for more. At most this often. */
const TOP_UPS = 2;

const CARD = "rounded-xl bg-card p-5 shadow-card sm:p-8";

export type BoardProps<S> = { spec: S; level: number; grade: Grade; run: Run };

type ClimbProps<S> = {
  kind: PuzzleKind<S>;
  /** How to play, in one or two sentences. */
  how: string;
  Board: ComponentType<BoardProps<S>>;
  /** What to read out for young students. */
  read?: (spec: S) => string;
  summarize: (correct: number, total: number) => string;
  game: GameProps;
};

/** A climbing puzzle from its first screen to its result. */
export function Climb<S extends object>(props: ClimbProps<S>) {
  const { kind, how, game } = props;
  const [supply] = useState(() => new Supply(kind, game.grade, game.seen));
  const [phase, setPhase] = useState<"brief" | "waiting" | "play">("brief");
  const [writer, setWriter] = useState<"writing" | "ready" | "off">("writing");
  const [first, setFirst] = useState<Dealt<S> | null>(null);
  const requests = useRef<AbortController | null>(null);
  const topUps = useRef(0);

  const write = async (levels: number[], signal: AbortSignal) => {
    const request: PuzzlesRequest = { game: kind.id, grade: game.grade, levels, avoid: writtenBefore(game.seen) };
    const answer = await callAi<{ puzzles: Written<S>[] }>("puzzles", request, signal, WRITE_MS);
    if (!signal.aborted && answer) supply.add(answer.puzzles);
    return answer !== null;
  };

  const begin = () => {
    setFirst(supply.take(game.level));
    setPhase("play");
  };

  const settle = useEffectEvent((written: boolean) => {
    setWriter(written && supply.ready(game.level) > 0 ? "ready" : "off");
    if (phase === "waiting") begin();
  });
  const prepare = useEffectEvent((signal: AbortSignal) => {
    const levels = perfectClimb(game.level, kind.rounds);
    // Two requests at once, so the first puzzles do not wait for the hardest ones.
    void write(levels.slice(CLIMB_STREAK), signal);
    return write(levels.slice(0, CLIMB_STREAK), signal);
  });

  useEffect(() => {
    const controller = new AbortController();
    requests.current = controller;
    void prepare(controller.signal).then((written) => {
      if (!controller.signal.aborted) settle(written);
    });
    return () => controller.abort();
  }, []);

  const onAnswer = (correct: boolean, nextLevel: number) => {
    const signal = requests.current?.signal;
    if (correct || writer !== "ready" || !signal || topUps.current >= TOP_UPS) return;
    // Another slip leads one level down, so have puzzles ready there too.
    const near = new Set([nextLevel, withinMission(nextLevel - 1, game.level)]);
    const missing = [...near].flatMap((level) => Array<number>(Math.max(0, CLIMB_STREAK - supply.ready(level))).fill(level));
    if (missing.length === 0) return;
    topUps.current += 1;
    void write(missing, signal);
  };

  if (phase === "play" && first) return <Play {...props} first={first} supply={supply} onAnswer={onAnswer} />;

  if (phase === "waiting") {
    return (
      <section className={`${CARD} flex flex-col items-center gap-6 py-16`}>
        <PetalLoader space="cogni" label="Claude is writing your puzzles" />
        <Button variant="charcoal" onClick={begin}>
          Start Without Waiting
        </Button>
      </section>
    );
  }

  const harder = kind.ladder[game.level];
  return (
    <section className={CARD}>
      <h2 className="heading-sm text-ink">How to Play</h2>
      <p className="body mt-2 text-ink-secondary">{how}</p>
      {game.grade <= READS_ALOUD_TO ? (
        <div className="mt-3">
          <ReadAloud text={how} />
        </div>
      ) : null}
      <LevelLadder level={game.level} />
      <dl className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-md bg-pill-ground p-4">
          <dt className="label text-violet-600">You start here</dt>
          <dd className="body mt-1 text-ink">{kind.ladder[game.level - 1]}</dd>
        </div>
        <div className="rounded-md bg-tag p-4">
          <dt className="label text-tag-ink">{harder ? `Then level ${game.level + 1}` : "The top"}</dt>
          <dd className="body mt-1 text-ink">{harder ?? `Level ${MAX_LEVEL} is as hard as it gets. Stay here as long as you can.`}</dd>
        </div>
      </dl>
      <p className="body-sm mt-4 text-ink-muted">Two right in a row and you climb a level. Two wrong and it gets easier.</p>
      <div role="status" className="body-sm mt-4 flex min-h-8 items-center gap-3 text-ink-secondary">
        {writer === "writing" ? <DotsLoader quiet size={24} /> : null}
        {writer === "writing"
          ? "Claude is writing new puzzles for you"
          : writer === "ready"
            ? "Your new puzzles are ready"
            : "Claude is not available now, so you get built-in puzzles"}
      </div>
      <div className="mt-5 pb-1">
        <Button size="lg" icon="arrow" onClick={() => (writer === "writing" ? setPhase("waiting") : begin())}>
          Start Playing
        </Button>
      </div>
    </section>
  );
}

function Play<S extends object>({
  kind,
  how,
  Board,
  read,
  summarize,
  game,
  first,
  supply,
  onAnswer,
}: ClimbProps<S> & { first: Dealt<S>; supply: Supply<S>; onAnswer: (correct: boolean, nextLevel: number) => void }) {
  const { run, round } = useClimb<Dealt<S>>({
    total: kind.rounds,
    start: game.level,
    first,
    make: (level) => supply.take(level),
    onAnswer,
    onFinish: game.onFinish,
    summarize: (correct) => summarize(correct, kind.rounds),
  });
  const submit: Run["submit"] = (answer) =>
    run.submit({ ...answer, detail: { ...answer.detail, question: round.key, source: round.source } });
  return (
    <GameFrame run={run} rule={kind.ladder[round.level - 1]}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SkillTag>{round.source === "ai" ? "Written by Claude" : "Built-in puzzle"}</SkillTag>
        {read && game.grade <= READS_ALOUD_TO ? <ReadAloud text={read(round.spec)} /> : null}
      </div>
      <p className="sr-only">{how}</p>
      <Board key={run.index} spec={round.spec} level={round.level} grade={game.grade} run={{ ...run, submit }} />
    </GameFrame>
  );
}
