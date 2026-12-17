import { z } from "zod";

import { ask } from "@/lib/ai/claude";
import { checkPrompt, puzzlePrompt } from "@/lib/ai/prompts";
import type { Recipe } from "@/lib/ai/recipes";
import type { PuzzlesRequest } from "@/lib/ai/schemas";

const WRITE_MS = 30_000;
const CHECK_MS = 12_000;
const ROOM_TO_WRITE = 12_000;

/** A nudge in a new direction each time, so the same request gives different puzzles. */
const SETTINGS = [
  "a night market", "a space station", "a cricket match", "a coral reef", "a train journey", "a bakery", "a science museum", "a mountain village",
  "a school play", "a rice farm", "a rainforest", "a robot club", "a harbour", "a library", "a desert camp", "a music festival", "a snow station",
  "a bicycle shop", "an airport", "a river boat", "a pottery class", "a weather station", "a zoo hospital", "a chess club", "a tea garden",
  "a film set", "a lighthouse", "a community kitchen", "an observatory", "a tailor's shop", "a bee farm", "a subway", "a fossil dig", "a swimming pool",
];

const pickSettings = (count: number) => SETTINGS.map((setting) => ({ setting, at: Math.random() })).sort((a, b) => a.at - b.at).slice(0, count).map((entry) => entry.setting);

const verdicts = z.object({ verdicts: z.array(z.object({ choice: z.int(), suitable: z.boolean() })) });

export type WrittenPuzzle = { level: number; spec: unknown };

/** Keeps the puzzles that Claude, asked again without the answers, solves the same way. */
async function checked(recipe: Recipe, puzzles: WrittenPuzzle[]): Promise<WrittenPuzzle[]> {
  const { checks } = recipe;
  if (!checks || puzzles.length === 0) return puzzles;
  const asked = puzzles.flatMap((puzzle) => checks(puzzle.spec, puzzle.level).map((check) => ({ puzzle, check })));
  const answer = await ask({
    system: checkPrompt,
    input: { questions: asked.map(({ check }, index) => ({ number: index + 1, text: check.text, options: check.options.map((option, at) => `${at + 1}. ${option}`) })) },
    schema: verdicts,
    timeoutMs: CHECK_MS,
    maxTokens: ROOM_TO_WRITE,
  });
  // Without a verdict on every question, nobody knows which ones are right.
  if (!answer || answer.verdicts.length !== asked.length) return [];
  const failed = new Set(
    asked.filter(({ check }, index) => {
      const { choice, suitable } = answer.verdicts[index];
      return !suitable || check.options[choice - 1] !== check.answer;
    }).map(({ puzzle }) => puzzle),
  );
  return puzzles.filter((puzzle) => !failed.has(puzzle));
}

/** New puzzles that passed every check. There may be fewer than asked for. */
export async function writePuzzles(recipe: Recipe, { grade, levels, avoid }: PuzzlesRequest): Promise<WrittenPuzzle[]> {
  const answer = await ask({
    system: puzzlePrompt(recipe.rules, levels.map((level) => ({ level, needs: recipe.needs(level) })), pickSettings(4)),
    input: { grade, avoid },
    schema: z.object({ puzzles: z.array(recipe.schema) }),
    timeoutMs: WRITE_MS,
    maxTokens: ROOM_TO_WRITE,
  });
  const puzzles = (answer?.puzzles ?? []).slice(0, levels.length).map((puzzle, index) => ({
    level: levels[index],
    spec: recipe.toSpec ? recipe.toSpec(puzzle as never) : puzzle,
  }));
  const fitting = puzzles.filter(({ level, spec }) => recipe.kind.fits(spec, level));
  if (fitting.length < puzzles.length) console.warn(`[ai] ${recipe.kind.id}: ${puzzles.length - fitting.length} of ${puzzles.length} puzzles did not fit`);
  const good = await checked(recipe, fitting);
  if (good.length < fitting.length) console.warn(`[ai] ${recipe.kind.id}: ${fitting.length - good.length} of ${fitting.length} puzzles failed the second check`);
  return good;
}
