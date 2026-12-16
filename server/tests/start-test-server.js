import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const serverDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const testDatabase = process.env.TEST_DB_NAME || "clinic_management_test";
if (!/^[A-Za-z0-9_]+_test$/.test(testDatabase)) {
  throw new Error("TEST_DB_NAME must be a database name ending in _test.");
}

const testEmail = process.env.TEST_ADMIN_EMAIL || "codex-test-admin@example.invalid";
const testPassword = process.env.TEST_ADMIN_PASSWORD || "Test-admin-password-123!";
const server = spawn(process.execPath, ["app.js"], {
  cwd: serverDirectory,
  env: {
    ...process.env,
    NODE_ENV: "test",
    DB_NAME: testDatabase,
    PORT: process.env.TEST_API_PORT || "5089",
    DEFAULT_ADMIN_EMAIL: testEmail,
    DEFAULT_ADMIN_PASSWORD: testPassword,
    JWT_SECRET: process.env.JWT_SECRET || "local-tests-only-jwt-secret-not-for-production",
  },
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill(signal));
}
server.on("error", (error) => {
  console.error("Unable to start test API:", error.message);
  process.exitCode = 1;
});
server.on("exit", (code) => {
  process.exitCode = code ?? 0;
});
