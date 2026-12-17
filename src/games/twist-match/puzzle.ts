import { isText, type PuzzleKind } from "@/games/climb/kind";
import { pick, randomInt, retry, shuffle, type Rng } from "@/games/random";
import { clampLevel } from "@/lib/training/progression";

export type Cell = { row: number; col: number };
/** One piece made of squares that touch. */
export type TwistSpec = { title: string; story: string; cells: Cell[] };

export const twistPlan = (level: number): { cells: number; options: number; mirrored: boolean } => {
  const safe = clampLevel(level);
  return { cells: [3, 4, 5, 4, 5, 6, 6, 7, 8, 9][safe - 1], options: safe === 1 ? 3 : safe <= 6 ? 4 : 6, mirrored: safe >= 4 };
};
export const PIECE_SIZE = 5;

/** Moves a piece to the top left and sorts it, so two equal pieces read the same. */
export function settle(cells: Cell[]): Cell[] {
  const top = Math.min(...cells.map((cell) => cell.row));
  const left = Math.min(...cells.map((cell) => cell.col));
  return cells.map(({ row, col }) => ({ row: row - top, col: col - left })).sort((a, b) => a.row - b.row || a.col - b.col);
}
export const nameOf = (cells: Cell[]) => settle(cells).map(({ row, col }) => `${row}${col}`).join(" ");
export const turn = (cells: Cell[], quarters: number): Cell[] =>
  settle(Array.from({ length: quarters }).reduce<Cell[]>((now) => now.map(({ row, col }) => ({ row: col, col: -row })), cells));
export const flip = (cells: Cell[]): Cell[] => settle(cells.map(({ row, col }) => ({ row, col: -col })));
const turnsOf = (cells: Cell[]) => [0, 1, 2, 3].map((quarters) => nameOf(turn(cells, quarters)));
export const isSamePiece = (a: Cell[], b: Cell[]) => turnsOf(a).includes(nameOf(b));

function isJoined(cells: Cell[]): boolean {
  const reached = [cells[0]];
  for (const now of reached) {
    for (const cell of cells) {
      if (!reached.includes(cell) && Math.abs(cell.row - now.row) + Math.abs(cell.col - now.col) === 1) reached.push(cell);
    }
  }
  return reached.length === cells.length;
}

function randomPiece(rng: Rng, count: number): Cell[] {
  const cells: Cell[] = [{ row: 0, col: 0 }];
  while (cells.length < count) {
    const from = pick(rng, cells);
    const [row, col] = pick(rng, [[0, 1], [1, 0], [0, -1], [-1, 0]]);
    const next = { row: from.row + row, col: from.col + col };
    if (!cells.some((cell) => cell.row === next.row && cell.col === next.col)) cells.push(next);
  }
  return settle(cells);
}

/** One of these is the same piece turned, and no other can be turned to match it. */
export function twistOptions({ cells }: TwistSpec, level: number, rng: Rng = Math.random): { options: Cell[][]; answer: number } {
  const turned = retry(() => {
    const next = turn(cells, randomInt(rng, 1, 3));
    return nameOf(next) !== nameOf(cells) ? next : null;
  });
  const options = [turned];
  const plan = twistPlan(level);
  if (plan.mirrored) options.push(turn(flip(cells), randomInt(rng, 0, 3)));
  while (options.length < plan.options) {
    const other = retry(() => {
      const piece = randomPiece(rng, cells.length <= 3 ? randomInt(rng, 3, 4) : cells.length);
      return small(piece) && !options.some((option) => isSamePiece(option, piece)) ? piece : null;
    });
    options.push(other);
  }
  const mixed = shuffle(rng, options);
  return { options: mixed, answer: mixed.indexOf(turned) };
}

const small = (cells: Cell[]) => settle(cells).every(({ row, col }) => row < PIECE_SIZE && col < PIECE_SIZE);

const STORIES = [
  ["The Jigsaw Box", "The same piece fell out of the box and turned around."],
  ["Space Blocks", "Blocks tumble in space. Find the one you are holding."],
  ["The Tile Maker", "One tile is the same, only turned."],
  ["Puzzle Biscuits", "The baker turned your biscuit on the tray."],
  ["The Robot's Spare Part", "The robot needs this exact part, whichever way it lies."],
] as const;

export const twistKind: PuzzleKind<TwistSpec> = {
  id: "twist-match",
  rounds: 8,
  ladder: [
    "Three squares. Find the same piece, turned",
    "Four squares",
    "Five squares",
    "Watch out for the mirror piece",
    "Five squares, with a mirror piece",
    "Six squares",
    "Six pieces to choose from",
    "Seven squares",
    "Eight squares",
    "Nine squares",
  ],
  builtIn: (level, { rng }) => {
    const [title, story] = pick(rng, STORIES);
    return { title, story, cells: retry(() => {
      const cells = randomPiece(rng, twistPlan(level).cells);
      return twistKind.fits({ title, story, cells }, level) ? cells : null;
    }) };
  },
  fits: ({ title, story, cells }, level) => {
    const plan = twistPlan(level);
    return (
      isText(title, 60) &&
      isText(story, 200) &&
      cells.length === plan.cells &&
      new Set(cells.map(({ row, col }) => `${row} ${col}`)).size === cells.length &&
      isJoined(cells) &&
      small(cells) &&
      // It has to look different when turned, and the mirror piece must be a different piece.
      turnsOf(cells).some((name) => name !== nameOf(cells)) &&
      (!plan.mirrored || !isSamePiece(cells, flip(cells)))
    );
  },
  key: ({ cells }) => nameOf(cells),
};
