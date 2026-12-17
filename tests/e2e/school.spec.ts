import { expect, test, type Page } from "@playwright/test";

import { GAMES } from "../../src/games/catalog";
import { GRADES } from "../../src/lib/training/types";
import { sitDown } from "./player";

let errors: string[];
test.beforeEach(({ page }) => {
  errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
});
test.afterEach(() => expect(errors).toEqual([]));

async function playRobotWalk(page: Page) {
  await page.getByRole("button", { name: /^Robot Walk/ }).click();
  for (let round = 1; round <= 6; round += 1) {
    await expect(page.getByText(`Round ${round} of 6`)).toBeVisible();
    await page.getByRole("button", { name: "row 1, column 4" }).click();
    await page.getByRole("button", { name: /Next Round|Finish the Game/ }).click();
  }
  await expect(page.getByText("Result saved")).toBeVisible();
  await page.getByRole("button", { name: "Back to Class", exact: true }).click();
}

test("a student walks into the 3D school, plays a game and keeps the result", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Enter the School" }).click();
  for (let grade = 1; grade <= 12; grade += 1) {
    await expect(page.getByRole("button", { name: `Grade ${grade}`, exact: true })).toBeVisible();
  }
  await page.getByRole("button", { name: "Grade 8", exact: true }).click();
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
  await page.getByRole("button", { name: "Grade 7", exact: true }).click();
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
    hasText: /^(Then What\?|Start Playing|I Am Ready|I Will Remember|Check My Word|Check My Basket|Check My Garden|Next Round|Finish the Game|Check My Story|It Is the Blue Jar|Just Guessing)$/,
  });
  const answers = buttons.filter({ hasNotText: /Read Aloud|Stop Reading|Hint|Test|Draw|Play Again|Back to Class/ });
  const finished = game.getByText("Result saved");
  await expect(buttons.first()).toBeVisible();
  for (let i = 0; i < 400 && !(await finished.isVisible()); i += 1) {
    const button = (await onward.count()) > 0 ? onward.first() : answers.first();
    // Errand Runner moves on by itself, so a button can go before it is pressed.
    await button.click({ timeout: 1_000 }).catch(() => {});
  }
  await expect(finished).toBeVisible();
}

for (const grade of GRADES.filter((item) => GAMES.some((game) => !game.mission && game.grades[0] === item))) {
  test(`Grade ${grade} plays its new puzzle games to the end on a phone`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await sitDown(page, grade, "Riya");
    await expect(page.getByText("Coming soon")).toHaveCount(0);
    // Each game once, in the youngest grade that has it.
    for (const { title } of GAMES.filter((game) => !game.mission && game.grades[0] === grade)) {
      await test.step(title, async () => {
        await page.getByRole("listitem").filter({ hasText: title }).getByRole("button").first().click();
        await playAnyhow(page);
        await page.getByRole("button", { name: "Back to Class", exact: true }).click();
      });
    }
  });
}

test("a second game asks different questions, even after a reload", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await sitDown(page, 9, "Meera");
  const clues = new Set<string>();
  for (let game = 1; game <= 2; game += 1) {
    await page.getByRole("button", { name: /^Bridge Word/ }).click();
    await page.getByRole("button", { name: "Start Playing" }).click();
    for (let round = 1; round <= 6; round += 1) {
      await expect(page.getByText(`Round ${round} of 6`)).toBeVisible();
      const section = page.locator("main > .fixed section");
      clues.add(await section.locator("ul").first().innerText());
      await section.locator("button:enabled").first().click();
      await page.getByRole("button", { name: /Next Round|Finish the Game/ }).click();
    }
    await expect(page.getByText("Result saved")).toBeVisible();
    await page.reload();
  }
  expect(clues.size).toBe(12);
});

test("Grade 2 gets words Claude wrote, and they get longer after right answers", async ({ page }) => {
  // Diya has not played yet, so the game starts at level 1.
  await sitDown(page, 2, "Diya");
  await page.getByRole("button", { name: /^Word Soup/ }).click();
  await expect(page.getByText("Your new puzzles are ready")).toBeVisible();
  await page.getByRole("button", { name: "Start Playing" }).click();
  await expect(page.getByText("Written by Claude")).toBeVisible();
  const board = page.locator("main > .fixed section");
  for (const word of ["cup", "hat"]) {
    await expect(page.getByText("Level 1", { exact: true })).toBeVisible();
    for (const letter of word) await board.getByRole("button", { name: new RegExp(`^${letter}$`, "i") }).first().click();
    await page.getByRole("button", { name: "Check My Word" }).click();
    if (word === "hat") await expect(page.getByText("climb to level 2")).toBeVisible();
    await page.getByRole("button", { name: "Next Round" }).click();
  }
  await expect(page.getByText("Level 2", { exact: true })).toBeVisible();
});

test("the catalogue shows which class each game suits, and opens the game after sign-in", async ({ page }) => {
  await page.goto("/games");
  const cards = page.locator("main").getByRole("listitem");
  await expect(cards).toHaveCount(GAMES.length);
  await page.getByRole("button", { name: "Grade 1", exact: true }).click();
  await expect(cards).toHaveCount(GAMES.filter((game) => game.grades.includes(1)).length);
  await expect(page.getByText("Made for Grade 1", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Pattern Parade/ }).click();
  await expect(page.getByText("Take your seat to play Pattern Parade")).toBeVisible();
  await page.getByRole("button", { name: "List View" }).click();
  await page.getByRole("button", { name: "Grade 1", exact: true }).click();
  await page.getByRole("button", { name: "Open the Classroom" }).click();
  await page.getByRole("button", { name: "Riya", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Pattern Parade" })).toBeVisible();
  // The game does not open again by itself.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Hello, Riya!" })).toBeVisible();
  await page.goto("/school?game=evidence-board");
  await expect(page.getByText("Evidence Board is for Grade 12")).toBeVisible();
});

test("staff add students, and pages fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/staff");
  await page.getByLabel("Names").fill("Tara\nOmar");
  await page.getByRole("button", { name: "Add to Class" }).click();
  await expect(page.getByRole("button", { name: "Remove Omar" })).toBeVisible();
  for (const path of ["/", "/games", "/school", "/staff"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  }
});
