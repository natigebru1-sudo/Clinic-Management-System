import test from "node:test";
import assert from "node:assert/strict";

const baseUrl = process.env.TEST_API_URL;
test("health endpoint returns the API health payload", { skip: !baseUrl && "Set TEST_API_URL to a running test API" }, async () => {
  const response = await fetch(new URL("/api/health", baseUrl));
  assert.equal(response.status, 200);
  const payload = await response.json();
  assert.equal(payload.message, "Clinic API is running");
  assert.ok(Number.isFinite(Date.parse(payload.timestamp)));
});

test("unknown API routes return not found", { skip: !baseUrl && "Set TEST_API_URL to a running test API" }, async () => {
  const response = await fetch(new URL("/api/__missing_test_route__", baseUrl));
  assert.equal(response.status, 404);
});
