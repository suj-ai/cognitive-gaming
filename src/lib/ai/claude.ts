import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/** Server only. The key stays here: browsers talk to the routes in src/app/api/ai. */

export const MODEL = process.env.AI_MODEL || "claude-opus-5-5";

/** A student is waiting, so give up early and let the built-in coach step in. */
const TIMEOUT_MS = 20_000;

let client: Anthropic | null = null;

export class AiOffError extends Error {}

/**
 * Asks Claude one question and returns an answer that fits the schema, or null when
 * there is no usable one. Throws AiOffError when no key is set up.
 */
export async function ask<Schema extends z.ZodType>({
  system,
  input,
  schema,
  timeoutMs = TIMEOUT_MS,
  maxTokens = 4000,
}: {
  system: string;
  input: unknown;
  schema: Schema;
  timeoutMs?: number;
  maxTokens?: number;
}): Promise<z.infer<Schema> | null> {
  try {
    client ??= new Anthropic({ timeout: TIMEOUT_MS, maxRetries: 1 });
    const request = {
      model: MODEL,
      max_tokens: maxTokens,
      // Low effort keeps the wait short. These are small, well-defined tasks.
      output_config: { effort: "low" as const, format: betaZodOutputFormat(schema) },
      // If a safety check declines by mistake, another Claude model answers instead.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default" as const,
      system,
      messages: [{ role: "user" as const, content: JSON.stringify(input) }],
    };
    const response = await client.beta.messages.parse(request, { timeout: timeoutMs });
    if (response.stop_reason !== "end_turn") {
      console.warn("[ai] No usable answer:", response.stop_reason);
      return null;
    }
    return response.parsed_output;
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) throw new AiOffError("The Anthropic key was not accepted.");
    if (error instanceof Anthropic.RateLimitError) console.warn("[ai] Rate limited");
    else if (error instanceof Anthropic.APIError) console.warn("[ai] Request failed:", error.status, error.message);
    // Without a key the SDK throws a plain error before sending anything.
    else if (error instanceof Error && /^Could not resolve auth/i.test(error.message)) throw new AiOffError(error.message);
    else console.warn("[ai] Unexpected answer:", error);
    return null;
  }
}
