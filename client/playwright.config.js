import { defineConfig } from "@playwright/test";
import net from "node:net";
import process from "node:process";

async function findAvailablePort(startPort) {
  for (let port = startPort; port < startPort + 100; port += 1) {
    const server = net.createServer();
    try {
      await new Promise((resolve, reject) => {
        server.once("error", reject);
        server.listen(port, "127.0.0.1", resolve);
      });
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
      return port;
    } catch (error) {
      server.close();
      if (error.code !== "EADDRINUSE") throw error;
    }
  }
  throw new Error(`No free test port found from ${startPort} to ${startPort + 99}`);
}

const apiPort = process.env.TEST_API_PORT
  ? Number(process.env.TEST_API_PORT)
  : await findAvailablePort(52089);
const clientPort = Number(process.env.TEST_CLIENT_PORT || 5174);
const apiUrl = `http://127.0.0.1:${apiPort}`;
const clientUrl = `http://127.0.0.1:${clientPort}`;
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
      command: "node app.js",
      cwd: "../server",
      url: `${apiUrl}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        PORT: String(apiPort),
        DB_NAME: process.env.TEST_DB_NAME || "clinic_management_test",
        DEFAULT_ADMIN_EMAIL: adminEmail,
        DEFAULT_ADMIN_PASSWORD: adminPassword,
        CLIENT_URL: clientUrl,
        JWT_SECRET: process.env.JWT_SECRET || "local-tests-only-jwt-secret-not-for-production",
        NODE_ENV: "test",
      },
    },
    {
      command: `node ./node_modules/vite/bin/vite.js --host 127.0.0.1 --port ${clientPort} --strictPort`,
      url: clientUrl,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { VITE_API_URL: `${apiUrl}/api` },
    },
  ],
});
