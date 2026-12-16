import { defineConfig } from "@playwright/test";
import process from "node:process";

const apiPort = Number(process.env.TEST_API_PORT || 5089);
const apiUrl = `http://127.0.0.1:${apiPort}`;
const clientUrl = "http://127.0.0.1:3000";
const adminEmail = process.env.TEST_ADMIN_EMAIL || "codex-test-admin@example.invalid";
const adminPassword = process.env.TEST_ADMIN_PASSWORD || "Test-admin-password-123!";

process.env.TEST_API_URL = apiUrl;
process.env.TEST_ADMIN_EMAIL = adminEmail;
process.env.TEST_ADMIN_PASSWORD = adminPassword;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: clientUrl,
    browserName: "chromium",
    headless: true,
  },
  webServer: [
    {
      command: "node ../server/tests/start-test-server.js",
      url: `${apiUrl}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        TEST_API_PORT: String(apiPort),
        TEST_DB_NAME: process.env.TEST_DB_NAME || "clinic_management_test",
        TEST_ADMIN_EMAIL: adminEmail,
        TEST_ADMIN_PASSWORD: adminPassword,
        NODE_ENV: "test",
      },
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --port 3000 --strictPort",
      url: clientUrl,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { VITE_API_URL: apiUrl },
    },
  ],
});
