import { answerWith } from "@/lib/ai/guard";
import { recipeFor } from "@/lib/ai/recipes";
import { puzzlesRequest } from "@/lib/ai/schemas";
import { writePuzzles } from "@/lib/ai/write";

/** Writing and checking takes two calls to Claude. */
export const maxDuration = 60;

/** Writes new puzzles for one game, one for each level asked for. */
export const POST = (request: Request) =>
  answerWith(request, {
    schema: puzzlesRequest.refine((input) => recipeFor(input.game) !== null),
    work: async (input) => {
      const recipe = recipeFor(input.game);
      const puzzles = recipe ? await writePuzzles(recipe, input) : [];
      return puzzles.length > 0 ? { puzzles } : null;
    },
  });
