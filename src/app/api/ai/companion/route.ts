import { ask } from "@/lib/ai/claude";
import { answerWith } from "@/lib/ai/guard";
import { companionPrompt } from "@/lib/ai/prompts";
import { companionAnswer, companionRequest, tidy } from "@/lib/ai/schemas";

/** Answers a question a student asks between waves. */
export const POST = (request: Request) =>
  answerWith(request, {
    schema: companionRequest,
    work: async (input) => {
      const answer = await ask({ system: companionPrompt, input, schema: companionAnswer });
      const reply = answer ? tidy(answer.reply, 400) : "";
      return reply ? { reply } : null;
    },
  });
