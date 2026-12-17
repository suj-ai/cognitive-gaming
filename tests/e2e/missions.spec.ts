import { expect, test, type Page } from "@playwright/test";

import { playWave, sitDown, type How } from "./player";

test.describe.configure({ mode: "parallel" });

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
});
test.afterEach(() => expect(errors).toEqual([]));

const withoutAi = (page: Page) =>
  page.route("**/api/ai/**", (route) => route.fulfill({ status: 503, contentType: "application/json", body: '{"error":"ai-off"}' }));

const games: Array<{ grade: number; title: string; inputs: How[] }> = [
  { grade: 6, title: "Shape Dock", inputs: ["drag", "tap", "keys", "drag"] },
  { grade: 9, title: "Signal Switch", inputs: ["keys", "tap", "keys", "tap"] },
  { grade: 12, title: "Echo Lab", inputs: ["tap", "keys", "tap", "keys"] },
];

for (const { grade, title, inputs } of games) {
  test(`${title} adapts with Claude and saves what it measured`, async ({ page }) => {
    test.setTimeout(240_000);
    await sitDown(page, grade, "Riya");
    // Only this grade's mission is on offer.
    for (const other of games.filter((game) => game.title !== title)) {
      await expect(page.getByRole("button", { name: new RegExp(`^${other.title}`) })).toHaveCount(0);
    }
    await page.getByRole("button", { name: new RegExp(`^${title}`) }).click();
    await expect(page.getByRole("heading", { name: "Mock Mission" })).toBeVisible();
    await expect(page.getByText("AI coach", { exact: true })).toBeVisible();

    const levels: number[] = [];
    for (let wave = 1; wave <= 4; wave += 1) {
      levels.push(...(await playWave(page, wave, inputs[wave - 1])));
      if (wave === 4) break;
      await expect(page.getByTestId("nova-says")).toHaveText(`Mock Nova saw wave ${wave}.`);
      if (wave === 1) {
        await page.screenshot({ path: `test-results/brief-${grade}.png`, fullPage: true });
        await page.getByLabel("Your question").fill("Any tricks?");
        await page.getByRole("button", { name: "Ask", exact: true }).click();
        await expect(page.getByTestId("nova-says")).toHaveText("Mock Nova heard: Any tricks?");
      }
    }
    // A quick and careful player climbs during the mission.
    expect(Math.max(...levels)).toBeGreaterThan(levels[0]);

    await expect(page.getByText("Result saved")).toBeVisible();
    const saved = await page.evaluate((id) => {
      const { school } = JSON.parse(window.localStorage.getItem("ur-cognitive.sample.v2")!);
      const students = school.classes.flatMap((entry: { students: object[] }) => entry.students) as Array<{ id: string; sessions: Array<Record<string, unknown>> }>;
      return students.find((student) => student.id === id)!.sessions[0];
    }, `sample-${grade}-riya`);
    expect(saved.accuracy).toBeGreaterThan(85);
    expect(saved.nextLevel).toBeGreaterThan(saved.level as number);
    expect(saved.metrics).toMatchObject({ impulseControl: expect.any(Number), processingSpeedMs: expect.any(Number), rtVariability: expect.any(Number) });
    expect((saved.path as unknown[]).length).toBeGreaterThan(1);
  });
}

test("a student who struggles gets an easier pace, an explanation and a hint, without AI", async ({ page }) => {
  test.setTimeout(180_000);
  await withoutAi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await sitDown(page, 8, "Kavya");
  await page.getByRole("button", { name: /^Shape Dock/ }).click();
  await expect(page.getByText("Built-in coach")).toBeVisible();
  const heard = new Set<string>();
  const listen = setInterval(() => void page.getByTestId("nova-says").innerText().then((text) => heard.add(text), () => {}), 150);
  const levels = await playWave(page, 1, "keys", { wrong: true });
  clearInterval(listen);
  expect(Math.min(...levels)).toBeLessThan(levels[0]);
  expect([...heard].some((text) => /slowing down|more time/.test(text)), [...heard].join(" | ")).toBe(true);

  // The three questions still work, and there is no free text without AI.
  await expect(page.getByRole("button", { name: "Start Wave 2" })).toBeVisible();
  await page.getByRole("button", { name: "Why Did It Change?" }).click();
  await expect(page.getByTestId("nova-says")).toHaveText(/slowing down|more time/);
  await expect(page.getByLabel("Your question")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  await page.screenshot({ path: "test-results/brief-phone.png", fullPage: true });
});

test("a slow Claude never holds up the game", async ({ page }) => {
  await page.route("**/api/ai/mission", () => new Promise(() => {}));
  await sitDown(page, 10, "Riya");
  await page.getByRole("button", { name: /^Signal Switch/ }).click();
  await page.getByRole("button", { name: "Start Without Waiting" }).click();
  await page.getByRole("button", { name: "Start Wave 1" }).click();
  await expect(page.getByTestId("press-board")).toBeVisible();

  // Pausing hides the board and starts the same shape again afterwards.
  await page.getByRole("button", { name: "Pause" }).click();
  await expect(page.getByText("Paused", { exact: true })).toBeVisible();
  await page.waitForTimeout(4_000);
  await expect(page.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
  await page.getByRole("button", { name: "Keep Playing" }).click();
  await expect(page.getByTestId("press-board").getByRole("img")).toBeVisible();
});

test("a teacher reads one student's report", async ({ page }) => {
  await page.goto("/staff");
  await page.getByRole("tab", { name: "Grade 8 A" }).click();
  await page.getByRole("button", { name: /^Report for/ }).first().click();
  for (const name of ["Accuracy Index", "Processing Speed", "Response Time Variability", "Selective Attention", "Impulse Control Index", "Cognitive Endurance Index"]) {
    await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Level During the Last Mission" })).toBeVisible();
  await page.getByRole("button", { name: "Write a Summary" }).click();
  await expect(page.getByText("Mock summary of the missions.")).toBeVisible();
  await expect(page.getByText("Written by AI")).toBeVisible();
  await page.screenshot({ path: "test-results/report.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

  await page.getByRole("button", { name: "Back to Class" }).click();
  await withoutAi(page);
  await page.getByRole("button", { name: /^Report for/ }).first().click();
  await page.getByRole("button", { name: "Write a Summary" }).click();
  await expect(page.getByText("Built-in summary")).toBeVisible();
});
