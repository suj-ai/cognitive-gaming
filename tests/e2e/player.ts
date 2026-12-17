import { expect, type Page } from "@playwright/test";

/** Plays missions by reading the rule and the shape on screen, as a student would. */

export async function sitDown(page: Page, grade: number, name: string) {
  await page.addInitScript(() => window.localStorage.setItem("ur-cognitive.view.v1", "list"));
  await page.goto("/school");
  await page.getByRole("button", { name: `Grade ${grade}`, exact: true }).click();
  await page.getByRole("button", { name: "Open the Classroom" }).click();
  await page.getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("heading", { name: `Hello, ${name}!` })).toBeVisible();
}

const shapeOnScreen = (page: Page) => page.locator("[data-testid=falling-shape] [role=img], [data-testid=press-board] [role=img]");

/** What the rule asks for: a dock number, "press", or null to leave it alone. */
export function decide(rule: string, item: string, before: string[], docks: string[]): number | "press" | null {
  const words = item.split(" ");
  const singular = (word: string) => word.replace(/s$/, "");
  const move = /same (?:outline|color)\. Leave (\w+) (?:shapes )?alone/.exec(rule);
  if (move) {
    const leave = move[1];
    if (words.includes(leave) || words.includes(singular(leave))) return null;
    return docks.findIndex((dock) => words.includes(dock));
  }
  const press = /^Catch (.+)\. Leave/.exec(rule);
  if (press) {
    const wanted = press[1].split(" ").filter((word) => word !== "shapes").map(singular);
    const plain = !/striped|dotted/.test(item);
    return wanted.every((word) => words.includes(word) || (word === "plain" && plain)) ? "press" : null;
  }
  const echo = /when the (shape|color|shape and color) (?:is|are) the same as (?:the one just before|(\d) shapes ago)/.exec(rule)!;
  const old = before.at(-Number(echo[2] ?? 1))?.split(" ");
  if (!old) return null;
  const shape = old.at(-1) === words.at(-1);
  const color = old.at(-2) === words.at(-2);
  return (echo[1] === "shape" ? shape : echo[1] === "color" ? color : shape && color) ? "press" : null;
}

export type How = "keys" | "tap" | "drag";

/** Plays one wave from its start button to the end. Returns the levels seen on the way. */
export async function playWave(page: Page, wave: number, how: How, { wrong = false } = {}): Promise<number[]> {
  await page.getByRole("button", { name: `Start Wave ${wave}` }).click();
  const board = page.locator("[data-testid=dock-board], [data-testid=press-board]");
  await expect(board).toBeVisible();
  const rule = await page.getByTestId("rule").innerText();
  const docks = (await page.getByTestId("dock-board").getByRole("button").allInnerTexts()).map((text) => text.replace(/^\d+\.\s*/, "").toLowerCase());
  const before: string[] = [];
  const levels: number[] = [];
  const shape = shapeOnScreen(page);
  for (;;) {
    // Either the next shape appears or the wave is over.
    const state = await Promise.race([
      shape.waitFor({ state: "visible", timeout: 15_000 }).then(() => "shape" as const, () => "over" as const),
      board.waitFor({ state: "detached", timeout: 15_000 }).then(() => "over" as const, () => "shape" as const),
    ]);
    if (state === "over") break;
    const item = await shape.getAttribute("aria-label", { timeout: 1_000 }).catch(() => null);
    if (!item) continue;
    const level = /Level (\d+)/.exec(await page.locator("section[aria-label^=Wave]").innerText().catch(() => ""));
    if (level) levels.push(Number(level[1]));
    let choice = decide(rule, item, before, docks);
    if (wrong) choice = typeof choice === "number" ? (choice + 1) % docks.length : null;
    before.push(item);
    if (choice === "press") {
      if (how === "keys") await page.keyboard.press("Space");
      else await board.click({ position: { x: 60, y: 60 } });
    } else if (choice !== null && how === "keys") {
      await page.keyboard.press(String(choice + 1));
    } else if (choice !== null && how === "tap") {
      await board.getByRole("button").nth(choice).click();
    } else if (choice !== null) {
      const from = (await page.getByTestId("falling-shape").boundingBox())!;
      const to = (await board.getByRole("button").nth(choice).boundingBox())!;
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
      await page.mouse.down();
      await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
      await page.mouse.up();
    }
    await shape.waitFor({ state: "detached", timeout: 15_000 });
  }
  return levels;
}
