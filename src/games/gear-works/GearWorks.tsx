"use client";

import { useState } from "react";

import { tokens } from "@/brand";
import { Feedback, GameFrame } from "@/games/GameFrame";
import { buildGearRound, type Gear, type GearRound } from "@/games/gear-works/puzzle";
import { Options } from "@/games/Options";
import type { GameProps } from "@/games/types";
import { useRun, type Run } from "@/games/useRun";

const ROUNDS = 6;
const COLORS = [tokens["chart-1"], tokens["chart-3"], tokens["chart-2"], tokens["orchid-400"], tokens["chart-4"]];
const TOOTH = 5;
/** Belts run on an inner wheel, so they stay clear of neighbouring gears. */
const PULLEY = 0.62;
const LINK_WORDS = { mesh: "touches", belt: "has a straight belt to", crossed: "has a crossed belt to" };

export default function GearWorks({ level, onFinish }: GameProps) {
  const [rounds] = useState(() => Array.from({ length: ROUNDS }, () => buildGearRound(level)));
  const run = useRun({
    total: rounds.length,
    onFinish,
    summarize: (correct) => `Followed the motion in ${correct} of ${rounds.length} machines.`,
  });
  return (
    <GameFrame run={run} rule="Follow the motion from gear 1 to the end">
      <Puzzle key={run.index} round={rounds[run.index]} run={run} />
    </GameFrame>
  );
}

function gearPath({ radius }: Gear): string {
  const teeth = Math.round(radius / 3);
  const points = Array.from({ length: teeth }, (_, tooth) => {
    const at = (part: number, r: number) => {
      const angle = ((tooth + part) / teeth) * Math.PI * 2;
      return `${(Math.cos(angle) * r).toFixed(2)},${(Math.sin(angle) * r).toFixed(2)}`;
    };
    return [at(0, radius - TOOTH), at(0.15, radius + 2), at(0.45, radius + 2), at(0.6, radius - TOOTH)];
  });
  return `M${points.flat().join("L")}Z`;
}

const describeMachine = ({ gears, links }: GearRound) =>
  links.map(({ from, to, kind }) => `Gear ${gears[from].label} ${LINK_WORDS[kind]} gear ${gears[to].label}.`).join(" ");

function Machine({ round, moving }: { round: GearRound; moving: boolean }) {
  const { gears, links, directions } = round;
  const margin = 12;
  const left = Math.min(...gears.map((gear) => gear.x - gear.radius)) - margin;
  const right = Math.max(...gears.map((gear) => gear.x + gear.radius)) + margin;
  const top = Math.min(...gears.map((gear) => gear.y - gear.radius)) - margin;
  const bottom = Math.max(...gears.map((gear) => gear.y + gear.radius)) + margin;

  return (
    <svg
      viewBox={`${left} ${top} ${right - left} ${bottom - top}`}
      className="mx-auto max-h-72 w-full"
      role="img"
      aria-label={`A machine of ${gears.length} gears. ${describeMachine(round)}`}
    >
      {gears.map((gear, index) => (
        <g key={gear.label} transform={`translate(${gear.x} ${gear.y})`}>
          <g
            className={moving && directions ? "animate-spin motion-reduce:animate-none" : undefined}
            style={{
              animationDuration: `${gear.radius / 9}s`,
              animationDirection: directions?.[index] === -1 ? "reverse" : "normal",
            }}
          >
            <path d={gearPath(gear)} fill={COLORS[index % COLORS.length]} />
            <circle cx={0} cy={-gear.radius * 0.78} r={2.5} fill={tokens.card} />
          </g>
          {links.some((link) => link.kind !== "mesh" && (link.from === index || link.to === index)) ? (
            <circle r={gear.radius * PULLEY} fill="none" stroke={tokens.charcoal} strokeWidth={4} />
          ) : null}
          <circle r={12} fill={tokens["navy-900"]} />
          <text
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={14}
            fontWeight={700}
            fill={tokens["on-violet"]}
          >
            {gear.label}
          </text>
        </g>
      ))}
      {links.map(({ from, to, kind }) => {
        if (kind === "mesh") return null;
        const [a, b] = [gears[from], gears[to]];
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        const [nx, ny] = [-(b.y - a.y) / length, (b.x - a.x) / length];
        return [1, -1].map((side) => {
          const end = kind === "belt" ? side : -side;
          return (
            <line
              key={`${from}-${to}-${side}`}
              x1={a.x + nx * a.radius * PULLEY * side}
              y1={a.y + ny * a.radius * PULLEY * side}
              x2={b.x + nx * b.radius * PULLEY * end}
              y2={b.y + ny * b.radius * PULLEY * end}
              stroke={tokens.charcoal}
              strokeWidth={4}
              strokeLinecap="round"
            />
          );
        });
      })}
    </svg>
  );
}

function Puzzle({ round, run }: { round: GearRound; run: Run }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const revealed = run.lastCorrect !== null;
  return (
    <>
      <Machine round={round} moving={revealed} />
      <p className="title my-5 text-ink">{round.question}</p>
      <Options
        options={round.options}
        answer={round.answer}
        chosen={chosen}
        revealed={revealed}
        onChoose={(option) => {
          setChosen(option);
          run.submit({
            correct: option === round.answer,
            prompt: `${describeMachine(round)} ${round.question}`,
            answer: option,
            expected: round.answer,
            detail: { gears: round.gears.length },
          });
        }}
      />
      <Feedback run={run}>{round.explanation}</Feedback>
    </>
  );
}
