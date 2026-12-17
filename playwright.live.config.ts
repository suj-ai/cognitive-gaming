import { execFileSync } from "node:child_process";

import { defineConfig } from "@playwright/test";

import sample from "./playwright.config";

/** Realtime and logins, against the local Supabase. Needs `npm run db:start` and the seed. */
const local = JSON.parse(execFileSync("npx", ["supabase", "status", "-o", "json"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));

export default defineConfig({
  ...sample,
  testDir: "tests/live",
  webServer: {
    command: "npx next build && npx next start -p 3210",
    url: "http://localhost:3210",
    timeout: 240_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: local.API_URL,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY,
    },
  },
});
