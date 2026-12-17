import { expect, test } from "@playwright/test";

import { playWave } from "../e2e/player";

/** A mission from sign-in to the teacher's report, on the local Supabase. Run with: npm run e2e:live */
const PASSWORD = "Flyers@123";
const PLAN = { kind: "dock", grade: 7, level: 3, because: "new", history: [] };
const SESSION = {
  game: "Shape Dock", input: "keys", daysAgo: 0, startLevel: 3, endLevel: 4, accuracy: 90,
  processingSpeedMs: 900, rtVariability: 0.2, selectiveAttention: 90, impulseControl: 90, endurance: 100,
};
const REPORT = { grade: 7, sessions: [SESSION], skills: [] };

test("a student signs in, plays a mission, and the teacher reads it", async ({ browser, request }) => {
  test.setTimeout(240_000);
  // The AI costs money, so nobody gets it without signing in.
  expect((await request.post("/api/ai/mission", { data: PLAN })).status()).toBe(401);

  const student = await (await browser.newContext()).newPage();
  await student.addInitScript(() => window.localStorage.setItem("ur-cognitive.view.v1", "list"));
  await student.goto("/school");
  // No grade to choose: the login already knows the class.
  await student.getByRole("button", { name: "Sign In", exact: true }).click();
  await student.getByLabel("Username").fill("sara.7a");
  await student.getByLabel("Password").fill(PASSWORD);
  await student.getByRole("button", { name: "Take My Seat" }).click();
  await expect(student.getByRole("heading", { name: "Hello, Sara!" })).toBeVisible();
  await expect(student.getByRole("button", { name: /^Echo Lab/ })).toHaveCount(0);

  await student.getByRole("button", { name: /^Shape Dock/ }).click();
  await expect(student.getByText("AI coach", { exact: true })).toBeVisible();
  for (let wave = 1; wave <= 4; wave += 1) await playWave(student, wave, wave % 2 ? "keys" : "drag");
  await expect(student.getByText("Result saved")).toBeVisible();
  // Summaries about students are for staff.
  expect((await student.request.post("/api/ai/insight", { data: REPORT })).status()).toBe(403);

  const teacher = await (await browser.newContext()).newPage();
  await teacher.goto("/staff");
  await teacher.getByLabel("Work email").fill("teacher.7a@cognispace.example");
  await teacher.getByLabel("Password").fill(PASSWORD);
  await teacher.getByRole("button", { name: "Sign In", exact: true }).click();
  await teacher.getByRole("tab", { name: "Grade 7 A" }).click();
  await teacher.getByRole("button", { name: "Report for Sara" }).click();
  await expect(teacher.getByRole("heading", { name: "Impulse Control Index" })).toBeVisible();
  await expect(teacher.getByRole("heading", { name: "Right Answers by Level" })).toBeVisible();
  await expect(teacher.getByRole("cell", { name: "Shape Dock" }).first()).toBeVisible();
  await teacher.getByRole("button", { name: "Write a Summary" }).click();
  await expect(teacher.getByText("Written by AI")).toBeVisible();
});
