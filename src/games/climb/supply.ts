import type { PuzzleKind } from "@/games/climb/kind";
import type { Rng } from "@/games/random";
import type { Grade } from "@/lib/training/types";

export type Written<S> = { level: number; spec: S };
export type Dealt<S> = Written<S> & { source: "ai" | "built-in"; key: string };

const AI_KEY = "ai:";
const KEY_LENGTH = 60;

/** What Claude wrote for this student before, so it can write something else. */
export const writtenBefore = (seen: readonly string[], limit = 24): string[] =>
  [...new Set(seen.filter((key) => key.startsWith(AI_KEY)).map((key) => key.slice(AI_KEY.length)))].slice(0, limit);

/** Hands out puzzles: Claude's first, then built-in ones, and nothing twice. */
export class Supply<S> {
  private pool: Written<S>[] = [];
  /** Newest first. */
  private used: string[] = [];

  constructor(
    private readonly kind: PuzzleKind<S>,
    private readonly grade: Grade,
    private readonly seen: readonly string[],
    private readonly rng: Rng = Math.random,
  ) {}

  private readonly keyOf = (spec: S, source: "ai" | "built-in") =>
    source === "ai" ? `${AI_KEY}${this.kind.key(spec)}`.slice(0, KEY_LENGTH) : this.kind.key(spec).slice(0, KEY_LENGTH);

  private isNew = (key: string) => !this.used.includes(key) && !this.seen.includes(key);

  add(puzzles: readonly Written<S>[]) {
    this.pool.push(...puzzles.filter(({ level, spec }) => this.kind.fits(spec, level) && this.isNew(this.keyOf(spec, "ai"))));
  }

  /** How many of Claude's puzzles are waiting at a level. */
  ready = (level: number) => this.pool.filter((puzzle) => puzzle.level === level).length;

  take(level: number): Dealt<S> {
    const at = this.pool.findIndex((puzzle) => puzzle.level === level && this.isNew(this.keyOf(puzzle.spec, "ai")));
    const source = at >= 0 ? "ai" : "built-in";
    const spec = at >= 0 ? this.pool.splice(at, 1)[0].spec : this.builtIn(level);
    const key = this.keyOf(spec, source);
    this.used.unshift(key);
    return { level, spec, source, key };
  }

  private builtIn(level: number): S {
    const make = () => this.kind.builtIn(level, { rng: this.rng, seen: [...this.used, ...this.seen], grade: this.grade });
    let spec = make();
    // A small level may run out of different puzzles, so this gives up after a few tries.
    for (let tries = 0; tries < 12 && this.used.includes(this.keyOf(spec, "built-in")); tries += 1) spec = make();
    return spec;
  }
}
