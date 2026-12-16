import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const serverDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testDatabase = process.env.TEST_DB_NAME || "clinic_management_test";
if (!/^[A-Za-z0-9_]+_test$/.test(testDatabase)) {
  throw new Error("TEST_DB_NAME must be a database name ending in _test.");
}

const port = Number(process.env.TEST_API_PORT || 5089);
const testEnvironment = {
  ...process.env,
  NODE_ENV: "test",
  DB_NAME: testDatabase,
  PORT: String(port),
  TEST_API_URL: `http://127.0.0.1:${port}`,
  TEST_ADMIN_EMAIL: process.env.TEST_ADMIN_EMAIL || "codex-test-admin@example.invalid",
  TEST_ADMIN_PASSWORD: process.env.TEST_ADMIN_PASSWORD || "Test-admin-password-123!",
  DEFAULT_ADMIN_EMAIL: process.env.TEST_ADMIN_EMAIL || "codex-test-admin@example.invalid",
  DEFAULT_ADMIN_PASSWORD: process.env.TEST_ADMIN_PASSWORD || "Test-admin-password-123!",
  JWT_SECRET: process.env.JWT_SECRET || "local-tests-only-jwt-secret-not-for-production",
};

function launchServer() {
  return spawn(process.execPath, ["app.js"], {
    cwd: serverDirectory,
    env: testEnvironment,
    stdio: "inherit",
  });
}

function runNode(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: serverDirectory,
      env: testEnvironment,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Test process exited with status ${code}`));
    });
  });
}

async function stopServer(server) {
  if (server.exitCode !== null || server.killed) return;
  server.kill();
  await new Promise((resolve) => server.once("close", resolve));
}

async function waitUntilHealthy(server) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`Test API exited during startup with status ${server.exitCode}`);
    }
    try {
      const response = await fetch(new URL("/api/health", testEnvironment.TEST_API_URL));
      if (response.ok) return;
    } catch {
      // The API is still starting or waiting for the test database.
    }
    await delay(500);
  }
  throw new Error("Test API did not become healthy within 60 seconds.");
}

async function runApiSuite() {
  let server = launchServer();
  try {
    await waitUntilHealthy(server);
    await runNode([
      "--test",
      "--test-concurrency=1",
      "tests/unit-tests.test.js",
      "tests/integration-tests.test.js",
      "tests/security-access-control-tests.test.js",
      "tests/end-to-end-tests.test.js",
      "tests/api-claims.test.js",
    ]);

    // Start with a fresh in-memory limiter bucket so the exact threshold test
    // does not depend on how many authentication tests ran above.
    await stopServer(server);
    server = launchServer();
    await waitUntilHealthy(server);
    await runNode(["--test", "tests/login-rate-limit.test.js"]);
  } finally {
    await stopServer(server);
  }
}

runApiSuite().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
