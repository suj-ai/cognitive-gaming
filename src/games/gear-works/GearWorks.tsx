"use client";

import { tokens } from "@/brand";
import { Climb, type BoardProps } from "@/games/climb/Climb";
import { Ask, Scene } from "@/games/climb/parts";
import { buildMachine, gearKind, type Gear, type GearSpec, type Machine as GearMachine } from "@/games/gear-works/puzzle";
import type { GameProps } from "@/games/types";

const COLORS = [tokens["chart-1"], tokens["chart-3"], tokens["chart-2"], tokens["orchid-400"], tokens["chart-4"]];
const TOOTH = 5;
/** Belts run on an inner wheel, so they stay clear of neighbouring gears. */
const PULLEY = 0.62;
const LINK_WORDS = { mesh: "touches", belt: "has a straight belt to", crossed: "has a crossed belt to" };

export default function GearWorks(game: GameProps) {
  return (
    <Climb
      kind={gearKind}
      game={game}
      Board={Board}
      how="Follow the motion from gear 1. Touching gears turn opposite ways, straight belts keep the direction and crossed belts reverse it. Small gears turn more often than big ones."
      summarize={(correct, total) => `Solved ${correct} of ${total} machines.`}
    />
  );
}

function gearPath({ radius, teeth }: Gear): string {
    const points = Array.from({ length: teeth }, (_, tooth) => {
    const at = (part: number, r: number) => {
      const angle = ((tooth + part) / teeth) * Math.PI * 2;
      return `${(Math.cos(angle) * r).toFixed(2)},${(Math.sin(angle) * r).toFixed(2)}`;
    };
    return [at(0, radius - TOOTH), at(0.15, radius + 2), at(0.45, radius + 2), at(0.6, radius - TOOTH)];
  });
  return `M${points.flat().join("L")}Z`;
}

const describeMachine = ({ gears, links }: GearMachine) =>
  links.map(({ from, to, kind }) => `Gear ${gears[from].label} ${LINK_WORDS[kind]} gear ${gears[to].label}.`).join(" ");

function Machine({ machine, moving }: { machine: GearMachine; moving: boolean }) {
  const { gears, links, directions } = machine;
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
      aria-label={`A machine of ${gears.length} gears. ${describeMachine(machine)}`}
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

function Board({ spec, run }: BoardProps<GearSpec>) {
  const machine = buildMachine(spec);
  // Every design was checked before it came here.
  if (!machine) return null;
  const teeth = machine.gears.map((gear) => `Gear ${gear.label} has ${gear.teeth} teeth.`).join(" ");
  const counts = spec.ask !== "direction" && spec.ask !== "twins";
  return (
    <>
      <Scene title={spec.title} story={spec.story} />
      <Machine machine={machine} moving={run.lastCorrect !== null} />
      {counts ? (
        <ul aria-label="Teeth on each gear" className="mt-4 flex flex-wrap justify-center gap-2">
          {machine.gears.map((gear) => (
            <li key={gear.label} className="body-sm rounded-pill bg-tag px-4 py-1 text-ink">
              Gear {gear.label}: <strong>{gear.teeth}</strong> teeth
            </li>
          ))}
        </ul>
      ) : null}
      <div className="mt-5">
        <Ask
          run={run}
          question={machine.question}
          options={machine.options}
          answer={machine.answer}
          described={`${describeMachine(machine)} ${counts ? teeth : ""}`}
          explanation={machine.explanation}
          detail={{ gears: machine.gears.length, ask: spec.ask }}
        />
      </div>
    </>
  );
}
