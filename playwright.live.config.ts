import { execFileSync } from "node:child_process";

import { defineConfig } from "@playwright/test";

import sample from "./playwright.config";

/** Realtime and logins, against the local Supabase. Needs `npm run db:start` and the seed. */
const local = JSON.parse(execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));

const [claude, app] = sample.webServer as Array<{ command: string; env?: Record<string, string> }>;

export default defineConfig({
  ...sample,
  testDir: "tests/live",
  webServer: [
    claude,
    {
      ...app,
      env: {
        ...app.env,
        NEXT_PUBLIC_SUPABASE_URL: local.API_URL,
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
      },
    },
  ],
});
