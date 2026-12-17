"use client";

import { useEffect, useEffectEvent, useMemo, useRef } from "react";

import { Button } from "@/brand";
import { SHAPES, type Stimulus } from "@/games/mission/rules";
import { ClutterArt, ShapeArt } from "@/games/mission/ShapeArt";
import type { WaveRun } from "@/games/mission/useWave";
import { shuffle } from "@/games/random";

/** A keyboard press on the button also arrives as a click. This tells them apart. */
const SAME_PRESS_MS = 400;

const said = ({ result, stimulus }: WaveRun) => {
  if (!result || !stimulus || stimulus.lead) return null;
  if (result.correct) return stimulus.target ? "Nice" : "Good call";
  return stimulus.target ? "Missed it" : "Not that one";
};

/** Grey shapes in some of the cells the signal is not in. */
const clutterFor = (stimulus: Stimulus, count: number) =>
  shuffle(Math.random, Array.from({ length: 9 }, (_, cell) => cell).filter((cell) => cell !== stimulus.cell))
    .slice(0, count)
    .map((cell) => ({ cell, shape: SHAPES[Math.floor(Math.random() * SHAPES.length)] }));

/** Signal Switch and Echo Lab: one answer, given by tapping anywhere, the button or the space bar. */
export function PressBoard({
  run,
  running,
  label,
  spread,
  clutter,
}: {
  run: WaveRun;
  running: boolean;
  label: "Catch" | "Match";
  /** Whether shapes appear around the board or always in the middle. */
  spread: boolean;
  clutter: number;
}) {
  const { stimulus, index, result, reply } = run;
  const board = useRef<HTMLDivElement>(null);
  const keyAt = useRef(0);
  const grey = useMemo(() => (stimulus ? clutterFor(stimulus, clutter) : []), [stimulus, clutter]);
  const press = (input: "tap" | "keys") => {
    if (stimulus && !result) reply("catch", input);
  };

  const pressKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== " " || event.metaKey || event.ctrlKey || event.altKey) return;
    const target = event.target as HTMLElement;
    // Space still works the Pause button and the close button.
    if (target.closest("button, a, input") && !board.current?.contains(target)) return;
    event.preventDefault();
    if (event.repeat) return;
    keyAt.current = performance.now();
    press("keys");
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => pressKey(event);
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);

  const place = (cell: number) => ({ left: `${(((cell % 3) + 0.5) / 3) * 100}%`, top: `${((Math.floor(cell / 3) + 0.5) / 3) * 100}%` });

  return (
    <div ref={board} data-testid="press-board" className="touch-manipulation select-none" onPointerDown={(event) => event.button === 0 && press("tap")}>
      <div
        className={`relative h-[46dvh] max-h-[30rem] min-h-64 w-full cursor-pointer overflow-hidden rounded-xl border-4 bg-gradient-to-b from-violet-100 to-info-tint ${
          result && !stimulus?.lead ? (result.correct ? "border-success" : "border-risk") : "border-transparent"
        }`}
      >
        {index < 0 && running ? (
          <p className="heading-md absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-violet-700">Get ready</p>
        ) : null}
        {stimulus && !result
          ? grey.map(({ cell, shape }) => (
              <span key={cell} className="absolute w-[14%] -translate-x-1/2 -translate-y-1/2 sm:w-[9%]" style={place(cell)}>
                <ClutterArt shape={shape} className="w-full" />
              </span>
            ))
          : null}
        {stimulus && !result ? (
          <span
            key={index}
            className={`mission-pop absolute -translate-x-1/2 -translate-y-1/2 ${spread ? "w-[24%] sm:w-[16%]" : "w-[38%] sm:w-[24%]"}`}
            style={place(spread ? stimulus.cell : 4)}
          >
            <ShapeArt item={stimulus.item} className="w-full drop-shadow-lg" />
          </span>
        ) : null}
        {stimulus?.lead && !result ? (
          <p className="label absolute inset-x-0 bottom-4 text-center text-ink-secondary">Remember this one</p>
        ) : null}
        {result ? (
          <p className={`heading-md absolute inset-x-0 top-1/2 -translate-y-1/2 text-center ${result.correct ? "text-success" : "text-risk"}`}>
            {said(run)}
          </p>
        ) : null}
      </div>
      <div className="mt-5 flex justify-center pb-1">
        <Button
          size="lg"
          disabled={!running}
          onClick={(event) => {
            // Pointers are handled above. A click without one comes from a keyboard or a screen reader.
            if (event.detail === 0 && performance.now() - keyAt.current > SAME_PRESS_MS) press("keys");
          }}
        >
          {label}
        </Button>
      </div>
    </div>
  );
}
