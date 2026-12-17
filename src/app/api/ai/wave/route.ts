import { ask } from "@/lib/ai/claude";
import { answerWith } from "@/lib/ai/guard";
import { wavePrompt } from "@/lib/ai/prompts";
import { movesFrom, shiftBy, tidy, toWave, waveAnswer, waveRequest, type Direction } from "@/lib/ai/schemas";
import { withinMission } from "@/lib/training/progression";

/** Looks at how the last wave went, then sets up the next one and explains it. */
export const POST = (request: Request) =>
  answerWith(request, {
    schema: waveRequest,
    work: async (input): Promise<Direction | null> => {
      const moves = movesFrom(input.level, (level) => withinMission(level, input.startLevel));
      const answer = await ask({ system: wavePrompt(input.kind, moves), input, schema: waveAnswer(input.kind, moves) });
      if (!answer) return null;
      const shift = shiftBy[answer.levelShift];
      // The message explains this exact wave and level, so they are used together or not at all.
      const wave = toWave(input.kind, answer.wave, input.level + shift);
      if (!wave) return null;
      return { shift, message: tidy(answer.message, 260), wave };
    },
  });
