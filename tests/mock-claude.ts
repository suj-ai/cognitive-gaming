import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

/**
 * A stand-in for the Anthropic API, so tests use the real SDK without a key or a
 * bill. It checks what a real request must have and answers in the same form.
 */

export type Asked = {
  model: string;
  system: string;
  betas: string;
  effort?: string;
  fallbacks?: unknown;
  input: Record<string, unknown>;
  schema: { properties: Record<string, unknown> };
};
export type Reply = object | { status: number } | { stop: string } | { raw: string };

export async function startMockClaude(reply: (asked: Asked) => Reply, port = 0): Promise<{ url: string; asked: Asked[]; server: Server }> {
  const asked: Asked[] = [];
  const server = createServer((request, response) => {
    let text = "";
    request.on("data", (part) => (text += part));
    request.on("end", () => {
      const send = (status: number, body: object) => {
        response.writeHead(status, { "content-type": "application/json" });
        response.end(JSON.stringify(body));
      };
      const fail = (status: number, message: string) => send(status, { type: "error", error: { type: "invalid_request_error", message } });
      if (!request.url?.startsWith("/v1/messages")) return fail(404, "not found");
      if (!request.headers.authorization) return fail(401, "no key");
      const body = JSON.parse(text);
      // The real API refuses these on this model.
      if (body.temperature !== undefined || body.thinking?.type === "disabled") return fail(400, "not supported for this model");
      if (body.output_config?.format?.type !== "json_schema") return fail(400, "expected a schema");
      const next: Asked = {
        model: body.model,
        system: typeof body.system === "string" ? body.system : body.system[0].text,
        betas: String(request.headers["anthropic-beta"] ?? ""),
        effort: body.output_config.effort,
        fallbacks: body.fallbacks,
        input: JSON.parse(typeof body.messages[0].content === "string" ? body.messages[0].content : body.messages[0].content[0].text),
        schema: body.output_config.format.schema,
      };
      asked.push(next);
      const answer = reply(next);
      if ("status" in answer) return fail(answer.status as number, "mock failure");
      const stop = "stop" in answer ? (answer.stop as string) : "end_turn";
      const words = "stop" in answer ? "" : "raw" in answer ? (answer.raw as string) : JSON.stringify(answer);
      send(200, {
        id: "msg_mock",
        type: "message",
        role: "assistant",
        model: body.model,
        content: [
          { type: "thinking", thinking: "", signature: "mock" },
          ...(words ? [{ type: "text", text: words, citations: null }] : []),
        ],
        stop_reason: stop,
        stop_sequence: null,
        stop_details: null,
        usage: { input_tokens: 1, output_tokens: 1, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 },
      });
    });
  });
  await new Promise<void>((resolve) => server.listen(port, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, asked, server };
}

const RULES = {
  dock: (text: string) => ({
    sortBy: "shape",
    docks: ["star", "circle", "square", "hexagon"].slice(0, Number(/"stay", level \d+: exactly (\d)/.exec(text)?.[1] ?? 2)),
    leave: { feature: "pattern", value: "striped" },
  }),
  signal: () => ({ shape: null, color: "orange", pattern: null }),
  echo: () => ({ match: "shape" }),
};

const WORDS: Record<number, string[]> = {
  3: ["cup", "hat", "bus"],
  4: ["kite", "drum", "leaf"],
  5: ["spoon", "chair", "clock"],
  6: ["pencil", "window", "basket"],
  7: ["blanket", "rainbow", "chicken"],
  8: ["elephant", "umbrella", "sandwich"],
};

/** Writes puzzles for Word Soup only. Other games then show that built-in puzzles take over. */
const cannedPuzzles = (system: string) =>
  [...system.matchAll(/^\d+\. Level \d+: a word of exactly (\d) letters/gm)].map(([, letters], index) => ({
    title: "Mock Kitchen",
    clue: `Mock clue number ${index + 1}.`,
    word: WORDS[Number(letters)][index % 3],
  }));

/** Sensible answers to each of the app's questions, for tests that only need AI to be there. */
export function cannedReply({ system, input, schema }: Asked): Reply {
  if ("reply" in schema.properties) return { reply: `Mock Nova heard: ${String(input.question)}` };
  if ("strategies" in schema.properties) {
    return { summary: "Mock summary of the missions.", strengths: ["Mock strength."], watch: [], strategies: [{ title: "Mock Strategy", how: "Try this." }] };
  }
  if ("puzzles" in schema.properties) return { puzzles: cannedPuzzles(system) };
  if ("verdicts" in schema.properties) return { verdicts: (input.questions as object[]).map(() => ({ choice: 1, suitable: true })) };
  const wave = { title: "Mock Wave", story: "A mock story.", hint: "A mock hint.", rule: RULES[input.kind as keyof typeof RULES](system) };
  return "firstWave" in schema.properties
    ? { title: "Mock Mission", greeting: "Mock hello.", levelShift: "stay", reason: "Mock reason.", firstWave: wave }
    : { levelShift: "stay", message: `Mock Nova saw wave ${Number(input.nextWave) - 1}.`, wave };
}

// `node tests/mock-claude.ts --serve 3211` runs it on its own, for the browser tests.
if (process.argv.includes("--serve")) void startMockClaude(cannedReply, Number(process.argv.at(-1)));
