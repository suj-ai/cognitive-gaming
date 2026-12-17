import { defineConfig } from "@playwright/test";

const MOCK_CLAUDE = "http://127.0.0.1:3211";

/** Runs the sample school, so it needs no backend. Claude is a stand-in, so it needs no key either. */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  use: { baseURL: "http://localhost:3210", channel: "chromium", viewport: { width: 1280, height: 800 } },
  webServer: [
    { command: "node --no-warnings tests/mock-claude.ts --serve 3211", port: 3211 },
    {
      command: "npx next build && npx next start -p 3210",
      url: "http://localhost:3210",
      timeout: 240_000,
      env: {
        NEXT_PUBLIC_SUPABASE_URL: "",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "",
        ANTHROPIC_BASE_URL: MOCK_CLAUDE,
        ANTHROPIC_API_KEY: "test-key",
      },
    },
  ],
});
