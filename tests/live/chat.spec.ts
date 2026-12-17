import { expect, test, type Browser, type Page } from "@playwright/test";

/** Uses the logins in supabase/seed.sql on the local Supabase. Run with: npm run e2e:live */
const PASSWORD = "Flyers@123";

async function open(browser: Browser, view: "list" | "scene" = "list"): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.addInitScript((value) => window.localStorage.setItem("ur-cognitive.view.v1", value), view);
  return page;
}

async function student(browser: Browser, username: string, view: "list" | "scene" = "list") {
  const page = await open(browser, view);
  await page.goto("/school");
  await page.getByRole("button", { name: "Grade 8", exact: true }).click();
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Take My Seat" }).click();
  await page.getByRole("button", { name: /^Chat/ }).click();
  await expect(page.getByText(/here now/)).toBeVisible();
  return page;
}

async function say(page: Page, text: string) {
  await page.getByLabel("Message", { exact: true }).fill(text);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("log").getByText(text)).toBeVisible();
}

test("classmates, another grade and a teacher talk live", async ({ browser }) => {
  const stamp = Date.now().toString(36);
  const riya = await student(browser, "riya.8a", "scene");
  const rohan = await student(browser, "Rohan.8A");
  const zoya = await student(browser, "zoya.9a");

  // The class room reaches classmates, and nobody else.
  await say(rohan, `Hi class ${stamp}`);
  await expect(riya.getByRole("log").getByText(`Hi class ${stamp}`)).toBeVisible();
  await expect(riya.getByText("2 people here now")).toBeVisible();
  // It also shows above Rohan's head in the 3D classroom.
  await expect(riya.locator("div[aria-hidden]").getByText(`Hi class ${stamp}`)).toBeVisible();
  await riya.screenshot({ path: "test-results/scene-chat.png" });
  await expect(zoya.getByText(`Hi class ${stamp}`)).toHaveCount(0);

  // The school room reaches every grade, and counts as unread where it is not open.
  await zoya.getByRole("tab", { name: "Whole School" }).click();
  await say(zoya, `Hi school ${stamp}`);
  await riya.getByRole("tab", { name: "Whole School (1)" }).click();
  await expect(riya.getByRole("log").getByText(`Hi school ${stamp}`)).toBeVisible();

  // Cheers arrive live, and a report reaches the teacher.
  const card = (page: Page, text: string) => page.getByRole("log").getByRole("listitem").filter({ hasText: text });
  await card(riya, `Hi school ${stamp}`).getByRole("button", { name: "Cheer Zoya" }).click();
  await expect(card(zoya, `Hi school ${stamp}`).getByText("Cheers (1)")).toBeVisible();

  const teacher = await open(browser);
  await teacher.goto("/staff");
  await teacher.getByLabel("Work email").fill("teacher.8a@cognispace.example");
  await teacher.getByLabel("Password").fill(PASSWORD);
  await teacher.getByRole("button", { name: "Sign In", exact: true }).click();
  await teacher.getByRole("tab", { name: /^Chat/ }).click();
  await expect(card(teacher, `Hi school ${stamp}`)).toBeVisible();
  await expect(teacher.getByText(/here now/)).toBeVisible();
  await card(riya, `Hi school ${stamp}`).getByRole("button", { name: "Report message from Zoya" }).click();
  await expect(card(teacher, `Hi school ${stamp}`).getByText("Reported")).toBeVisible();
  await teacher.screenshot({ path: "test-results/staff-chat.png" });

  // Hiding takes it away from students at once.
  await card(teacher, `Hi school ${stamp}`).getByRole("button", { name: "Hide" }).click();
  await expect(riya.getByText(`Hi school ${stamp}`)).toHaveCount(0);
  await expect(zoya.getByText(`Hi school ${stamp}`)).toHaveCount(0);

  // Announcements reach everyone.
  await teacher.getByText("Send as an announcement").click();
  await say(teacher, `Assembly ${stamp}`);
  await expect(card(zoya, `Assembly ${stamp}`)).toContainText("announcement");

  // Pausing stops one student from writing, until the teacher lets them back.
  await teacher.getByRole("tab", { name: "Classes", exact: true }).click();
  await teacher.getByRole("tab", { name: "Grade 8 A" }).click();
  await teacher.getByRole("button", { name: "Pause chat for Rohan" }).click();
  await expect(teacher.getByText("Chat paused for Rohan")).toBeVisible();
  await rohan.getByLabel("Message", { exact: true }).fill("Still here?");
  await rohan.getByRole("button", { name: "Send" }).click();
  await expect(rohan.getByText("Your teacher has paused chat for you.")).toBeVisible();
  await teacher.getByRole("button", { name: "Resume chat for Rohan" }).click();
  await expect(teacher.getByText("Rohan can chat again")).toBeVisible();
  await say(rohan, `Back again ${stamp}`);

  // A teacher can set a password. This one is the same, so the seed still holds.
  await teacher.getByRole("button", { name: "Change password for Sara" }).click();
  await teacher.getByRole("dialog").getByLabel("Password").fill(PASSWORD);
  await teacher.getByRole("button", { name: "Save Login" }).click();
  await expect(teacher.getByRole("dialog").getByText("sara.8a")).toBeVisible();

  // A student is not staff, and stays signed in after a reload.
  await zoya.goto("/staff");
  await expect(zoya).toHaveURL(/sign-in/);
  await rohan.reload();
  await expect(rohan.getByRole("heading", { name: "Hello, Rohan!" })).toBeVisible();
  await rohan.getByRole("button", { name: "Leave My Seat" }).click();
  await expect(rohan.getByRole("button", { name: "Grade 8", exact: true })).toBeVisible();
});
