import { ask } from "@/lib/ai/claude";
import { answerWith } from "@/lib/ai/guard";
import { missionPrompt } from "@/lib/ai/prompts";
import { missionAnswer, missionRequest, movesFrom, shiftBy, tidy, toWave, type Plan } from "@/lib/ai/schemas";
import { clampLevel } from "@/lib/training/progression";

/** Plans a new mission from the student's earlier results. */
export const POST = (request: Request) =>
  answerWith(request, {
    schema: missionRequest,
    work: async (input): Promise<Plan | null> => {
      // Without results there is nothing to base a different start on.
      const moves = movesFrom(input.level, input.history.length > 0 ? clampLevel : () => input.level);
      const answer = await ask({ system: missionPrompt(input.kind, moves), input, schema: missionAnswer(input.kind, moves) });
      if (!answer) return null;
      const shifted = input.level + shiftBy[answer.levelShift];
      // The rule was written for the suggested level. Keep that level if the rule needs it.
      const atShifted = toWave(input.kind, answer.firstWave, shifted);
      const wave = atShifted ?? toWave(input.kind, answer.firstWave, input.level);
      if (!wave) return null;
      return {
        title: tidy(answer.title, 60),
        greeting: tidy(answer.greeting, 220),
        level: atShifted ? shifted : input.level,
        // A reason for a shift that did not happen would be wrong.
        reason: atShifted || shifted === input.level ? tidy(answer.reason, 220) : "",
        wave,
      };
    },
  });
