import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Page } from "@playwright/test";

import { decide, sitDown } from "./player";

/**
 * Plays with the real hand tracker. The camera is a canvas that shows photos of a real
 * open hand and a real fist (from MediaPipe's own test images), moved around by the test.
 */
const photo = (name: string) => `data:image/jpeg;base64,${readFileSync(join(__dirname, "hands", name)).toString("base64")}`;

async function fakeCamera(page: Page) {
  await page.addInitScript(
    ({ open, fist }) => {
      const load = (src: string) => Object.assign(new Image(), { src });
      const pictures = { open: load(open), fist: load(fist) };
      const hand = { x: 0.5, y: 0.5, pose: "open" as "open" | "fist" | "none" };
      const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 480 });
      const draw = () => {
        const pen = canvas.getContext("2d")!;
        pen.fillStyle = "#fff";
        pen.fillRect(0, 0, 640, 480);
        // x and y are where the palm should be in the camera's own, unmirrored picture.
        if (hand.pose === "open") pen.drawImage(pictures.open, 370, 0, 350, 382, hand.x * 640 - 105, hand.y * 480 - 115, 210, 229);
        if (hand.pose === "fist") pen.drawImage(pictures.fist, 80, 40, 210, 314, hand.x * 640 - 85, hand.y * 480 - 75, 170, 254);
      };
      setInterval(draw, 33);
      Object.assign(window, { hand, stops: 0 });
      navigator.mediaDevices.getUserMedia = async () => {
        const stream = canvas.captureStream(30);
        for (const track of stream.getTracks()) {
          const stop = track.stop.bind(track);
          track.stop = () => {
            (window as unknown as { stops: number }).stops += 1;
            stop();
          };
        }
        return stream;
      };
    },
    { open: photo("right_hands.jpg"), fist: photo("fist.jpg") },
  );
}

const pose = (page: Page, change: object) => page.evaluate((next) => void Object.assign((window as unknown as { hand: object }).hand, next), change);
const cursor = (page: Page) => page.getByTestId("hand-cursor");

/** Moves the hand until the cursor is over a point on the board, the way a person corrects by eye. */
async function steer(page: Page, aim: () => Promise<{ x: number; y: number } | null>, near: number) {
  let at = await page.evaluate(() => ({ ...(window as unknown as { hand: { x: number; y: number } }).hand }));
  for (let i = 0; i < 40; i += 1) {
    const [goal, box, board] = await Promise.all([aim(), cursor(page).boundingBox(), page.getByTestId("dock-board").boundingBox()]);
    if (!goal || !board) return false;
    if (box) {
      const dx = (goal.x - box.x - box.width / 2) / board.width;
      const dy = (goal.y - box.y - box.height / 2) / board.height;
      if (Math.hypot(dx, dy) < near) return true;
      at = { x: Math.max(0.12, Math.min(0.88, at.x - dx * 0.35)), y: Math.max(0.12, Math.min(0.88, at.y + dy * 0.35)) };
      await pose(page, { x: at.x, y: at.y });
    }
    await page.waitForTimeout(90);
  }
  return false;
}
const middle = (box: { x: number; y: number; width: number; height: number } | null) => box && { x: box.x + box.width / 2, y: box.y + box.height / 2 };

test("a Grade 6 student drags shapes to docks with a hand in front of the camera", async ({ page }) => {
  test.setTimeout(180_000);
  const elsewhere: string[] = [];
  page.on("request", (request) => {
    if (!/^(http:\/\/localhost:3210|data:|blob:)/.test(request.url())) elsewhere.push(request.url());
  });
  await fakeCamera(page);
  await sitDown(page, 6, "Riya");
  await page.getByRole("button", { name: /^Shape Dock/ }).click();
  await expect(page.getByRole("button", { name: "Start Wave 1" })).toBeEnabled();
  await page.getByText("Hand Camera").click();
  await expect(page.getByTestId("hand-status")).toContainText("I can see your hand", { timeout: 40_000 });
  await page.getByRole("button", { name: "Start Wave 1" }).click();

  const board = page.getByTestId("dock-board");
  const rule = await page.getByTestId("rule").innerText();
  const docks = (await board.getByRole("button").allInnerTexts()).map((text) => text.replace(/^\d+\.\s*/, "").toLowerCase());
  const shape = page.getByTestId("falling-shape");
  let dropped = 0;
  for (let tries = 0; tries < 10 && dropped < 2; tries += 1) {
    await shape.waitFor({ timeout: 15_000 });
    const item = (await shape.getByRole("img").getAttribute("aria-label"))!;
    const dock = decide(rule, item, [], docks);
    if (typeof dock === "number") {
      await pose(page, { pose: "open" });
      if (await steer(page, async () => middle(await shape.boundingBox({ timeout: 500 }).catch(() => null)), 0.1)) {
        await pose(page, { pose: "fist" });
        await expect(cursor(page)).toHaveAttribute("data-grabbing", "true", { timeout: 3_000 });
        await steer(page, async () => middle(await board.getByRole("button").nth(dock).boundingBox()), 0.07);
        if (dropped === 0) await page.screenshot({ path: "test-results/hand.png" });
        await pose(page, { pose: "open" });
        if (await board.getByText("Nice", { exact: true }).waitFor({ timeout: 2_500 }).then(() => true, () => false)) dropped += 1;
      }
    }
    await shape.waitFor({ state: "detached", timeout: 20_000 });
  }
  expect(dropped).toBe(2);
  // The camera picture and the tracker stay on this site.
  expect(elsewhere).toEqual([]);

  // Closing the game turns the camera off.
  await page.getByRole("button", { name: "Back to class", exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { stops: number }).stops)).toBeGreaterThan(0);
});

test("without a camera the game says so and carries on", async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("no", "NotAllowedError");
    };
  });
  await sitDown(page, 7, "Riya");
  await page.getByRole("button", { name: /^Shape Dock/ }).click();
  await page.getByText("Hand Camera").click();
  await expect(page.getByText("The camera is not ready")).toBeVisible();
  await page.getByRole("button", { name: "Start Wave 1" }).click();
  await expect(page.getByTestId("falling-shape")).toBeVisible();
});

test("older grades are not offered the camera", async ({ page }) => {
  await sitDown(page, 11, "Riya");
  await page.getByRole("button", { name: /^Echo Lab/ }).click();
  await expect(page.getByRole("button", { name: "Start Wave 1" })).toBeVisible();
  await expect(page.getByText("Hand Camera")).toHaveCount(0);
});
