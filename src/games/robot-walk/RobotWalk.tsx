"use client";

import { useEffect, useState } from "react";

import { tokens } from "@/brand";
import { useClimb } from "@/games/climb/useClimb";
import { Feedback, GameFrame } from "@/games/GameFrame";
import { buildRobotRound, describeCommand, type RobotCommand, type RobotRound } from "@/games/robot-walk/puzzle";
import type { GameProps } from "@/games/types";
import type { Run } from "@/games/useRun";

const ROUNDS = 6;
const STEP_MS = 260;
const HEADING_NAMES = ["up", "right", "down", "left"];

export default function RobotWalk({ level, onFinish }: GameProps) {
  const { run, round } = useClimb({
    total: ROUNDS,
    start: level,
    first: () => buildRobotRound(level),
    make: buildRobotRound,
    onFinish,
    summarize: (correct) => `Predicted the robot's last square in ${correct} of ${ROUNDS} programs.`,
  });
  return (
    <GameFrame run={run} rule="Run the program in your head, then tap the square where the robot stops">
      <Puzzle key={run.index} round={round} run={run} />
    </GameFrame>
  );
}

/** Points up. The square turns it to face the robot's heading. */
function Robot() {
  return (
    <svg viewBox="0 0 24 24" className="h-4/5 w-4/5" aria-hidden>
      <path d="M12 1.5 16 6H8z" fill={tokens["chart-3"]} />
      <rect x="5" y="7" width="14" height="13" rx="4" fill={tokens["violet-600"]} />
      <circle cx="9.5" cy="12.5" r="1.6" fill={tokens.card} />
      <circle cx="14.5" cy="12.5" r="1.6" fill={tokens.card} />
    </svg>
  );
}

function Star() {
  return (
    <svg viewBox="0 0 24 24" className="absolute right-0.5 top-0.5 h-4 w-4" aria-hidden>
      <path
        d="m12 2 3 6.6 7 .8-5.2 4.8 1.5 7L12 17.6 5.7 21.2l1.5-7L2 9.4l7-.8z"
        fill={tokens["chart-3"]}
      />
    </svg>
  );
}

function Program({ commands }: { commands: RobotCommand[] }) {
  return (
    <ol className="space-y-2">
      {commands.map((command, index) => (
        <li key={index} className="body-sm rounded-sm bg-tag px-4 py-2 text-ink">
          {command.kind === "repeat" ? (
            <>
              <span className="font-semibold text-tag-ink">Repeat {command.times} times</span>
              <div className="mt-2 border-l-2 border-violet-300 pl-3">
                <Program commands={command.body} />
              </div>
            </>
          ) : (
            describeCommand(command)
          )}
        </li>
      ))}
    </ol>
  );
}

function Puzzle({ round, run }: { round: RobotRound; run: Run }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const revealed = run.lastCorrect !== null;
  const { size, path, stars, answer } = round;

  // After an answer, the robot walks its program.
  useEffect(() => {
    if (!revealed || step >= path.length - 1) return;
    const timer = window.setTimeout(() => setStep(step + 1), STEP_MS);
    return () => window.clearTimeout(timer);
  }, [path.length, revealed, step]);

  const robot = path[step];
  const trail = new Set(path.slice(0, step + 1).map((at) => at.y * size + at.x));
  const place = (cell: number) => `row ${Math.floor(cell / size) + 1}, column ${(cell % size) + 1}`;

  const choose = (cell: number) => {
    setChosen(cell);
    run.submit({
      correct: cell === answer,
      prompt: round.program.map(describeCommand).join(", "),
      answer: place(cell),
      expected: place(answer),
      detail: { size, startX: round.start.x, startY: round.start.y, startHeading: round.start.heading },
    });
  };

  const tone = (cell: number) => {
    if (revealed && cell === answer) return "border-success bg-success-tint";
    if (revealed && cell === chosen) return "border-risk bg-risk-tint";
    if (revealed && trail.has(cell)) return "border-violet-300 bg-violet-100";
    return "border-line bg-wash enabled:hover:border-violet-600 enabled:hover:bg-violet-100";
  };

  return (
    <>
      <div className="grid gap-6 md:grid-cols-[minmax(0,400px)_1fr] md:gap-10">
        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}>
          {Array.from({ length: size * size }, (_, cell) => {
            const hasRobot = robot.y * size + robot.x === cell;
            const hasStar = stars.includes(cell);
            return (
              <button
                key={cell}
                type="button"
                disabled={revealed}
                aria-label={`${place(cell)}${hasStar ? ", star" : ""}${
                  hasRobot ? `, robot facing ${HEADING_NAMES[robot.heading]}` : ""
                }`}
                onClick={() => choose(cell)}
                className={`relative flex aspect-square items-center justify-center rounded-sm border-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-violet-300 ${tone(cell)}`}
              >
                {hasStar ? <Star /> : null}
                {hasRobot ? (
                  <span
                    className="flex h-full w-full items-center justify-center"
                    style={{ transform: `rotate(${robot.heading * 90}deg)` }}
                  >
                    <Robot />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
        <div>
          <h3 className="title text-ink">Program</h3>
          <div className="mt-3">
            <Program commands={round.program} />
          </div>
          <p className="body-sm mt-4 text-ink-muted">The orange arrow shows which way the robot faces.</p>
        </div>
      </div>
      <Feedback run={run}>The robot stops at {place(answer)}. Watch it walk the program.</Feedback>
    </>
  );
}
