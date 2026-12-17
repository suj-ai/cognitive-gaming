import type { Server } from "node:http";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import type { MissionRequest, WaveRequest } from "@/lib/ai/schemas";
import { cannedReply, startMockClaude, type Asked, type Reply } from "./mock-claude";

/** The AI routes, through the real Anthropic SDK, against a stand-in server. */

let server: Server;
let asked: Asked[];
let reply: (asked: Asked) => Reply = cannedReply;

beforeAll(async () => {
  const mock = await startMockClaude((question) => reply(question));
  ({ server, asked } = mock);
  vi.stubEnv("ANTHROPIC_BASE_URL", mock.url);
  vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
});
afterAll(() => {
  server.close();
  vi.unstubAllEnvs();
});
beforeEach(() => {
  reply = cannedReply;
  asked.length = 0;
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

async function post(route: "mission" | "wave" | "companion" | "insight" | "puzzles", body: unknown) {
  const { POST } = await import(`@/app/api/ai/${route}/route.ts`);
  const response: Response = await POST(new Request("http://app/api", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }));
  return { status: response.status, body: await response.json() };
}

const past = { daysAgo: 2, startLevel: 2, endLevel: 3, accuracy: 80, processingSpeedMs: 1200, rtVariability: 0.2, selectiveAttention: 70, impulseControl: 55, endurance: 90 };
const mission: MissionRequest = { kind: "dock", grade: 8, level: 3, because: "steady", history: [past] };
const stats = { total: 12, right: 10, missedTargets: 1, caughtDecoys: 1, wrongChoices: 0, averageMs: 1300 };
const wave: WaveRequest = { kind: "dock", grade: 8, startLevel: 3, level: 3, nextWave: 2, mission: "M", lastRule: "R", waves: [stats] };
const ruleWith = (docks: string[]) => ({ sortBy: "shape", docks, leave: { feature: "pattern", value: "striped" } });
const words = { title: "T", story: "S", hint: "H" };

describe("planning a mission", () => {
  it("sends the results without a name, and returns a plan", async () => {
    const { status, body } = await post("mission", { ...mission, name: "Riya" });
    expect(status).toBe(200);
    expect(body).toMatchObject({ title: "Mock Mission", level: 3, wave: { rule: { kind: "dock", docks: ["star", "circle", "square"] } } });
    expect(asked[0]).toMatchObject({ model: "claude-opus-5-5", effort: "low", fallbacks: "default" });
    expect(asked[0].betas).toContain("server-side-fallback-2026-07-01");
    expect(asked[0].input.history).toEqual([past]);
    expect(JSON.stringify(asked[0])).not.toContain("Riya");
  });

  it("lets Claude shift the start by one, only with results to go on", async () => {
    reply = () => ({ title: "T", greeting: "G", levelShift: "down", reason: "R", firstWave: { ...words, rule: ruleWith(["star", "circle"]) } });
    expect((await post("mission", mission)).body).toMatchObject({ level: 2, reason: "R" });
    // Two docks do not fit level 3, where a new student starts, so the built-in plan takes over.
    expect((await post("mission", { ...mission, because: "new", history: [] })).status).toBe(502);
  });

  it("keeps the level, and drops the reason, when the rule does not fit the shift", async () => {
    reply = () => ({ title: "T", greeting: "G", levelShift: "down", reason: "One easier", firstWave: { ...words, rule: ruleWith(["star", "circle", "square"]) } });
    expect((await post("mission", mission)).body).toMatchObject({ level: 3, reason: "" });
  });

  it("works for all three games", async () => {
    for (const [kind, level] of [["dock", 1], ["signal", 5], ["echo", 8]] as const) {
      const { status, body } = await post("mission", { ...mission, kind, level });
      expect(status, kind).toBe(200);
      expect(body.wave.rule.kind).toBe(kind);
    }
  });
});

describe("directing the next wave", () => {
  it("moves the level and explains it", async () => {
    reply = () => ({ levelShift: "up", message: "You were quick.", wave: { ...words, rule: ruleWith(["star", "circle", "square"]) } });
    expect((await post("wave", wave)).body).toMatchObject({ shift: 1, message: "You were quick." });
  });

  it("offers only moves that will happen, so the message cannot announce any other", async () => {
    const offered = () => (asked.at(-1)!.schema.properties.levelShift as { enum: string[] }).enum;
    await post("wave", wave);
    expect(offered()).toEqual(["down", "stay", "up"]);
    // Three above the start is the limit, and so is level 10.
    for (const [startLevel, level] of [[3, 6], [9, 10]]) {
      expect((await post("wave", { ...wave, startLevel, level })).body.shift).toBe(0);
      expect(offered()).toEqual(["down", "stay"]);
      expect(asked.at(-1)!.system).toContain("The level cannot go up now");
    }
    await post("wave", { ...wave, startLevel: 1, level: 1 });
    expect(offered()).toEqual(["stay", "up"]);
    await post("mission", { ...mission, because: "new", history: [] });
    expect(offered()).toEqual(["stay"]);
  });

  it("tells Claude what the rule needs at the level it moves to", async () => {
    reply = () => ({ levelShift: "up", message: "M", wave: { ...words, rule: ruleWith(["star", "circle", "square", "hexagon"]) } });
    expect((await post("wave", { ...wave, level: 5 })).body.shift).toBe(1);
    expect(asked.at(-1)!.system).toContain('"stay", level 5: exactly 3 docks');
    expect(asked.at(-1)!.system).toContain('"up", level 6: exactly 4 docks');
  });
});

const pal = (answer: string, rhyme: string) => ({ title: "At the Zoo", prompt: `Which word rhymes with ${rhyme}?`, answer, wrong: ["pond", "leaf", "stone"], hint: "Say it out loud.", explanation: "They end with the same sound." });
const puzzles = { game: "word-pals", grade: 1, levels: [1, 1], avoid: ["old one"] };
type Question = { number: number; text: string; options: string[] };

describe("writing puzzles", () => {
  const answerWith = (first: string, second: string, choose: (question: Question) => { choice: number; suitable: boolean }) => (question: Asked) =>
    "puzzles" in question.schema.properties
      ? { puzzles: [pal(first, "mat"), pal(second, "fog")] }
      : { verdicts: (question.input.questions as Question[]).map(choose) };
  const optionFor = ({ options }: Question, word: string) => options.findIndex((option) => option.endsWith(` ${word}`)) + 1;

  it("asks for one puzzle for each level, and leaves out what was seen", async () => {
    const { status, body } = await post("puzzles", { game: "word-soup", grade: 2, levels: [1, 1, 3], avoid: ["cat"], name: "Riya" });
    expect(status).toBe(200);
    expect(body.puzzles.map((puzzle: { level: number }) => puzzle.level)).toEqual([1, 1, 3]);
    expect(asked).toHaveLength(1);
    expect(asked[0].input).toEqual({ grade: 2, avoid: ["cat"] });
    expect(asked[0].system).toContain("3. Level 3: a word of exactly");
    expect(JSON.stringify(asked[0])).not.toContain("Riya");
  });

  it("keeps a worded puzzle only when Claude solves it again without the answer", async () => {
    reply = answerWith("cat", "dog", (question) => ({ choice: question.text.includes("mat") ? optionFor(question, "cat") : optionFor(question, "pond"), suitable: true }));
    const { body } = await post("puzzles", puzzles);
    expect(body.puzzles.map((puzzle: { spec: { answer: string } }) => puzzle.spec.answer)).toEqual(["cat"]);
    const check = asked[1];
    expect(JSON.stringify(check.input)).not.toContain("explanation");
    expect(JSON.stringify(check.input)).not.toContain("answer");
  });

  it("drops puzzles that are not suitable, or that nobody checked", async () => {
    reply = answerWith("cat", "dog", (question) => ({ choice: optionFor(question, question.text.includes("mat") ? "cat" : "dog"), suitable: !question.text.includes("mat") }));
    expect((await post("puzzles", puzzles)).body.puzzles).toHaveLength(1);
    reply = (question) => ("puzzles" in question.schema.properties ? { puzzles: [pal("cat", "mat"), pal("dog", "fog")] } : { status: 400 });
    expect(await post("puzzles", puzzles)).toEqual({ status: 502, body: { error: "no-answer" } });
  });

  it("throws away a puzzle that breaks the rules of its level", async () => {
    reply = () => ({ puzzles: [{ title: "T", clue: "A long word.", word: "elephant" }] });
    expect((await post("puzzles", { game: "word-soup", grade: 2, levels: [1], avoid: [] })).status).toBe(502);
  });

  it("refuses games it has no recipe for", async () => {
    expect((await post("puzzles", { ...puzzles, game: "two-jars" })).status).toBe(400);
    expect((await post("puzzles", { ...puzzles, levels: [] })).status).toBe(400);
    expect((await post("puzzles", { ...puzzles, grade: 13 })).status).toBe(400);
    expect(asked).toHaveLength(0);
  });
});

describe("questions and summaries", () => {
  it("answers a student", async () => {
    const question = { kind: "signal", grade: 9, level: 4, rule: "R", hint: "H", lastChange: "C", stats, question: "  Why?  " };
    expect((await post("companion", question)).body).toEqual({ reply: "Mock Nova heard: Why?" });
    expect((await post("companion", { ...question, question: "x".repeat(201) })).status).toBe(400);
    expect((await post("companion", { ...question, question: "   " })).status).toBe(400);
  });

  it("summarises for a teacher", async () => {
    const { body } = await post("insight", { grade: 8, sessions: [{ ...past, game: "Shape Dock", input: "hand" }], skills: [{ skill: "Focus", score: 60 }] });
    expect(body).toMatchObject({ summary: "Mock summary of the missions.", strategies: [{ title: "Mock Strategy" }] });
  });
});

describe("when something is wrong", () => {
  it("refuses nonsense before it costs anything", async () => {
    expect((await post("mission", "not json")).status).toBe(400);
    expect((await post("mission", { ...mission, level: 11 })).status).toBe(400);
    expect((await post("mission", { ...mission, history: Array(6).fill(past) })).status).toBe(400);
    expect((await post("mission", "x".repeat(20_001))).status).toBe(413);
    expect(asked).toHaveLength(0);
  });

  it("says there is no answer when Claude declines, is cut off, breaks the form or fails", async () => {
    for (const bad of [{ stop: "refusal" }, { stop: "max_tokens" }, { raw: "{\"title\":" }, { raw: "{\"title\":\"only\"}" }, { status: 400 }] as Reply[]) {
      reply = () => bad;
      expect(await post("mission", mission), JSON.stringify(bad)).toEqual({ status: 502, body: { error: "no-answer" } });
    }
  });

  it("says AI is off when the key is refused", async () => {
    reply = () => ({ status: 401 });
    expect(await post("mission", mission)).toEqual({ status: 503, body: { error: "ai-off" } });
  });

  it("says AI is off when there is no key", async () => {
    vi.resetModules();
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    vi.stubEnv("ANTHROPIC_AUTH_TOKEN", "");
    vi.stubEnv("HOME", "/nonexistent");
    expect(await post("mission", mission)).toEqual({ status: 503, body: { error: "ai-off" } });
    expect(asked).toHaveLength(0);
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.resetModules();
  });

  it("stops after 200 calls an hour in the sample school", async () => {
    vi.resetModules();
    const question = { kind: "echo", grade: 12, level: 7, rule: "R", hint: "H", lastChange: "C", stats: null, question: "Hi" };
    const statuses: number[] = [];
    for (let i = 0; i < 201; i += 1) statuses.push((await post("companion", question)).status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(200);
    expect(statuses.at(-1)).toBe(429);
  });
});
