import { randomInt, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type RobotCommand =
  | { kind: "forward"; steps: number }
  | { kind: "turn"; side: "left" | "right" }
  | { kind: "star"; side: "left" | "right" }
  | { kind: "repeat"; times: number; body: RobotCommand[] };

export type RobotState = { x: number; y: number; heading: number };

export type RobotRound = {
  size: number;
  start: RobotState;
  stars: number[];
  program: RobotCommand[];
  /** Every state from the start to the end. */
  path: RobotState[];
  answer: number;
};

const HEADINGS = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const;

/** Runs a program. Null when the robot would leave the floor. */
export function runRobot(
  program: RobotCommand[],
  start: RobotState,
  size: number,
  stars: number[],
): RobotState[] | null {
  const path = [start];
  const execute = (commands: RobotCommand[]): boolean => {
    for (const command of commands) {
      const now = path[path.length - 1];
      if (command.kind === "forward") {
        for (let i = 0; i < command.steps; i += 1) {
          const at = path[path.length - 1];
          const [dx, dy] = HEADINGS[at.heading];
          const next = { x: at.x + dx, y: at.y + dy, heading: at.heading };
          if (next.x < 0 || next.y < 0 || next.x >= size || next.y >= size) return false;
          path.push(next);
        }
      } else if (command.kind === "repeat") {
        for (let i = 0; i < command.times; i += 1) if (!execute(command.body)) return false;
      } else if (command.kind === "turn" || stars.includes(now.y * size + now.x)) {
        path.push({ ...now, heading: (now.heading + (command.side === "right" ? 1 : 3)) % 4 });
      }
    }
    return true;
  };
  return execute(program) ? path : null;
}

export const describeCommand = (command: RobotCommand): string => {
  if (command.kind === "forward") return `Forward ${command.steps}`;
  if (command.kind === "turn") return `Turn ${command.side}`;
  if (command.kind === "star") return `If on a star, turn ${command.side}`;
  return `Repeat ${command.times} times: ${command.body.map(describeCommand).join(", ")}`;
};

export function buildRobotRound(level: number, rng: Rng = Math.random): RobotRound {
  const safe = clampLevel(level);
  const size = safe <= 4 ? 5 : safe <= 7 ? 6 : 7;
  const commandCount = 3 + Math.ceil(safe / 2);
  const side = () => (rng() < 0.5 ? ("left" as const) : ("right" as const));
  const forward = (max: number): RobotCommand => ({
    kind: "forward",
    steps: randomInt(rng, 1, max),
  });

  return retry(() => {
    const start = {
      x: randomInt(rng, 0, size - 1),
      y: randomInt(rng, 0, size - 1),
      heading: randomInt(rng, 0, 3),
    };
    const program: RobotCommand[] = [];
    for (let i = 0; i < commandCount; i += 1) {
      program.push(i % 2 === 0 ? forward(3) : { kind: "turn", side: side() });
    }
    if (safe >= 5) {
      const body: RobotCommand[] = [forward(2), { kind: "turn", side: side() }];
      if (safe >= 9) body.push(forward(1));
      program.splice(2 * randomInt(rng, 0, 1), 1, {
        kind: "repeat",
        times: safe >= 7 ? randomInt(rng, 2, 3) : 2,
        body,
      });
    }
    const plain = runRobot(program, start, size, []);
    if (!plain) return null;
    let stars: number[] = [];
    if (safe >= 8) {
      const at = 2 * randomInt(rng, 0, Math.floor((program.length - 1) / 2)) + 1;
      program.splice(at, 0, { kind: "star", side: side() });
      stars = shuffle(
        rng,
        Array.from({ length: size * size }, (_, index) => index),
      ).slice(0, Math.round(size * 1.6));
    }
    const path = runRobot(program, start, size, stars);
    if (!path) return null;
    const end = path[path.length - 1];
    if (end.x === start.x && end.y === start.y) return null;
    return { size, start, stars, program, path, answer: end.y * size + end.x };
  });
}
