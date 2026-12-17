"use client";

import { useState } from "react";

import { Button, tokens } from "@/brand";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Scene } from "@/games/climb/parts";
import { Feedback } from "@/games/GameFrame";
import { FLOWERS, gardenKind, gardenPlan, isGiven, MIRROR_TEXT, missingFlowers, spotName, type Flower, type GardenSpec, type Mirror } from "@/games/mirror-garden/puzzle";
import type { GameProps } from "@/games/types";

const PAINT: Record<Flower, string> = { violet: tokens["violet-400"], orange: tokens["chart-3"], teal: tokens["chart-2"] };

export default function MirrorGarden(game: GameProps) {
  return (
    <Climb
      kind={gardenKind}
      game={game}
      Board={Board}
      how="One part of the garden is planted. Choose a color, then tap squares to plant the mirrored part. Tap a flower again to take it out."
      read={(spec) => spec.story}
      summarize={(correct, total) => `Planted ${correct} of ${total} gardens perfectly.`}
    />
  );
}

function FlowerArt({ color }: { color: Flower }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="h-4/5 w-4/5">
      {[0, 72, 144, 216, 288].map((angle) => (
        <ellipse key={angle} cx="12" cy="6.5" rx="3.6" ry="5" fill={PAINT[color]} transform={`rotate(${angle} 12 12)`} />
      ))}
      <circle cx="12" cy="12" r="2.8" fill={tokens.card} />
    </svg>
  );
}

/** Where the garden folds. A half turn has no fold, only a middle. */
function Fold({ mirror }: { mirror: Mirror }) {
  const line = { stroke: tokens["violet-600"], strokeWidth: 1.2, strokeDasharray: "3 2" };
  return (
    <svg viewBox="0 0 100 100" aria-hidden className="pointer-events-none absolute inset-0 h-full w-full">
      {mirror === "side" || mirror === "both" ? <line x1="50" y1="0" x2="50" y2="100" {...line} /> : null}
      {mirror === "down" || mirror === "both" ? <line x1="0" y1="50" x2="100" y2="50" {...line} /> : null}
      {mirror === "diagonal" ? <line x1="0" y1="0" x2="100" y2="100" {...line} /> : null}
      {mirror === "turn" ? <circle cx="50" cy="50" r="3" fill={tokens["violet-600"]} /> : null}
    </svg>
  );
}

function Board({ spec, level, run }: BoardProps<GardenSpec>) {
  const { size, mirror } = gardenPlan(level);
  const colors = FLOWERS.filter((color) => spec.flowers.some((flower) => flower.color === color));
  const [color, setColor] = useState<Flower>(colors[0]);
  const [planted, setPlanted] = useState<Record<string, Flower>>({});
  const revealed = run.lastCorrect !== null;
  const given = new Map(spec.flowers.map((flower) => [spotName(flower), flower.color]));
  const missing = missingFlowers(spec, level);
  const inWords = (flowers: Iterable<readonly [string, Flower]>) => [...flowers].map(([spot, name]) => `${name} at ${spot}`).sort().join("; ").slice(0, 500);

  const check = () => {
    const mine = Object.entries(planted);
    run.submit({
      correct: mine.length === missing.size && mine.every(([spot, name]) => missing.get(spot) === name),
      prompt: `${MIRROR_TEXT[mirror]} Planted: ${inWords(given)}.`,
      answer: inWords(mine) || "Nothing",
      expected: inWords(missing),
    });
  };

  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <p className="title mb-4 text-ink">{MIRROR_TEXT[mirror]}</p>
      {revealed || colors.length === 1 ? null : (
        <fieldset className="mb-4 flex flex-wrap gap-3">
          <legend className="sr-only">Flower color</legend>
          {colors.map((name) => (
            <label key={name} className={`body-sm flex min-h-11 cursor-pointer items-center gap-2 rounded-pill border-2 px-4 font-semibold text-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet-300 ${color === name ? "border-violet-600 bg-violet-100" : "border-line bg-card"}`}>
              <input type="radio" name="flower" className="sr-only" checked={color === name} onChange={() => setColor(name)} />
              <span aria-hidden className="h-4 w-4 rounded-pill" style={{ background: PAINT[name] }} />
              {name[0].toUpperCase() + name.slice(1)}
            </label>
          ))}
        </fieldset>
      )}
      <div className="relative mx-auto w-full max-w-md">
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {Array.from({ length: size * size }, (_, index) => {
            const spot = { row: Math.floor(index / size), col: index % size };
            const name = spotName(spot);
            const fixed = isGiven(spot, size, mirror) || (mirror === "diagonal" && spot.row === spot.col);
            const flower = given.get(name) ?? planted[name];
            const wrong = revealed && !fixed && planted[name] !== missing.get(name);
            const shown = revealed && !fixed ? (missing.get(name) ?? planted[name]) : flower;
            return (
              <button
                key={name}
                type="button"
                aria-label={`row ${spot.row + 1}, column ${spot.col + 1}${flower ? `, ${flower}` : ", empty"}`}
                disabled={fixed || revealed}
                onClick={() => {
                  const next = { ...planted };
                  if (planted[name] === color) delete next[name];
                  else next[name] = color;
                  setPlanted(next);
                }}
                className={`flex aspect-square items-center justify-center rounded-sm border-2 focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-violet-300 ${
                  wrong ? "border-risk bg-risk-tint" : revealed && !fixed && shown ? "border-success bg-success-tint" : fixed ? "border-tag bg-tag" : "border-line bg-card enabled:hover:border-violet-600"
                }`}
              >
                {shown ? <FlowerArt color={shown} /> : null}
              </button>
            );
          })}
        </div>
        <Fold mirror={mirror} />
      </div>
      {revealed ? null : (
        <Button className="mt-6 mb-1" onClick={check}>
          Check My Garden
        </Button>
      )}
      <Feedback run={run}>{run.lastCorrect ? "Every flower is in its place." : `The garden now shows where the flowers belong. ${MIRROR_TEXT[mirror]}`}</Feedback>
    </>
  );
}
