import { ask } from "@/lib/ai/claude";
import { answerWith } from "@/lib/ai/guard";
import { insightPrompt } from "@/lib/ai/prompts";
import { insightAnswer, insightRequest, tidy, type Insight } from "@/lib/ai/schemas";

/** Puts one student's results into words for a teacher. */
export const POST = (request: Request) =>
  answerWith(request, {
    schema: insightRequest,
    staffOnly: true,
    work: async (input): Promise<Insight | null> => {
      const answer = await ask({ system: insightPrompt, input, schema: insightAnswer });
      if (!answer) return null;
      const points = (items: string[]) => items.slice(0, 3).map((item) => tidy(item, 240));
      return {
        summary: tidy(answer.summary, 700),
        strengths: points(answer.strengths),
        watch: points(answer.watch),
        strategies: answer.strategies.slice(0, 3).map(({ title, how }) => ({ title: tidy(title, 60), how: tidy(how, 320) })),
      };
    },
  });
