import { expect, test, type Page } from "@playwright/test";

import { GAMES } from "../../src/games/catalog";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
});
test.afterEach(() => expect(errors).toEqual([]));

async function playRobotWalk(page: Page) {
  await page.getByRole("button", { name: /^Robot Walk/ }).click();
  for (let round = 1; round <= 5; round += 1) {
    await expect(page.getByText(`Round ${round} of 5`)).toBeVisible();
    await page.getByRole("button", { name: "row 1, column 4" }).click();
    await page.getByRole("button", { name: /Next Round|Finish the Game/ }).click();
  }
  await expect(page.getByText("Result saved")).toBeVisible();
  await page.getByRole("button", { name: "Back to Class", exact: true }).click();
}

test("a student walks into the 3D school, plays a game and keeps the result", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Enter the School" }).click();
  for (const grade of [6, 7, 8, 9, 10, 11, 12]) {
    await expect(page.getByRole("button", { name: `Grade ${grade}`, exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: "Grade 8" }).click();
  await page.getByRole("button", { name: "Open the Classroom" }).click();
  await page.getByRole("button", { name: "Kavya" }).click();
  await page.getByRole("button", { name: "List View" }).click();
  await playRobotWalk(page);

  await page.reload();
  await page.getByRole("button", { name: "My Progress" }).click();
  await expect(page.getByRole("dialog").getByRole("listitem").first()).toContainText("Robot Walk");
});

test("the list view does the same on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/school");
  await page.getByRole("button", { name: "Grade 7" }).click();
  await page.getByLabel("Class code").fill("NOPE");
  await page.getByRole("button", { name: "Open the Classroom" }).click();
  await expect(page.getByText("No class has that code.")).toBeVisible();
  await page.getByLabel("Class code").fill("grade7aa");
  await page.getByRole("button", { name: "Open the Classroom" }).click();
  await page.getByRole("button", { name: "Riya" }).click();
  await playRobotWalk(page);
  await expect(page.getByRole("heading", { name: "Hello, Riya!" })).toBeVisible();
});

/** Plays the open game to the end without trying to be right. */
async function playAnyhow(page: Page) {
  const game = page.locator("main > .fixed").last();
  const buttons = game.locator("section button:enabled:not([role=switch])");
  const onward = buttons.filter({
    hasText: /^(Then What\?|I Am Ready|I Will Remember|Next Round|Finish the Game|Check My Story|It Is the Blue Jar|Just Guessing)$/,
  });
  const answers = buttons.filter({ hasNotText: /Hint|Test|Draw|Play Again|Back to Class/ });
  const finished = game.getByText("Result saved");
  await expect(buttons.first()).toBeVisible();
  for (let i = 0; i < 400 && !(await finished.isVisible()); i += 1) {
    const button = (await onward.count()) > 0 ? onward.first() : answers.first();
    // Errand Runner moves on by itself, so a button can go before it is pressed.
    await button.click({ timeout: 1_000 }).catch(() => {});
  }
  await expect(finished).toBeVisible();
}

test("every game can be played to the end on a phone", async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/school");
  await page.getByRole("button", { name: "Grade 12" }).click();
  await page.getByRole("button", { name: "Open the Classroom" }).click();
  await page.getByRole("button", { name: "Riya" }).click();
  await expect(page.getByText("Coming soon")).toHaveCount(0);
  for (const { title } of GAMES) {
    await test.step(title, async () => {
      await page.getByRole("button", { name: new RegExp(`^${title}`) }).click();
      await playAnyhow(page);
      await page.getByRole("button", { name: "Back to Class", exact: true }).click();
    });
  }
});

test("a second game asks different questions, even after a reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/school");
  await page.getByRole("button", { name: "Grade 9" }).click();
  await page.getByRole("button", { name: "Open the Classroom" }).click();
  await page.getByRole("button", { name: "Meera" }).click();
  const clues = new Set<string>();
  for (let game = 1; game <= 2; game += 1) {
    await page.getByRole("button", { name: /^Bridge Word/ }).click();
    for (let round = 1; round <= 5; round += 1) {
      await expect(page.getByText(`Round ${round} of 5`)).toBeVisible();
      const section = page.locator("main > .fixed section");
      clues.add(await section.locator("ul").innerText());
      await section.locator("button:enabled").first().click();
      await page.getByRole("button", { name: /Next Round|Finish the Game/ }).click();
    }
    await expect(page.getByText("Result saved")).toBeVisible();
    await page.reload();
  }
  // Grades 9 and 10 can move to another bank between games, which is also all new.
  expect(clues.size).toBe(10);
});

test("staff add students, and pages fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/staff");
  await page.getByLabel("Names").fill("Tara\nOmar");
  await page.getByRole("button", { name: "Add to Class" }).click();
  await expect(page.getByRole("button", { name: "Remove Omar" })).toBeVisible();
  for (const path of ["/", "/school", "/staff"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});
