import { defineConfig } from "@playwright/test";

/** Runs the sample school, so it needs no backend. */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  use: { baseURL: "http://localhost:3210", channel: "chromium", viewport: { width: 1280, height: 800 } },
  webServer: {
    command: "npx next build && npx next start -p 3210",
    url: "http://localhost:3210",
    timeout: 240_000,
    env: { NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "" },
  },
});
