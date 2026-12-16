import test from "node:test";
import assert from "node:assert/strict";

const baseUrl = process.env.TEST_API_URL;
test("login rejects invalid credentials without issuing a token", { skip: !baseUrl && "Set TEST_API_URL to a running test API" }, async () => {
  const response = await fetch(new URL("/api/auth/login", baseUrl), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "invalid-test-user@example.invalid", password: "incorrect" }),
  });
  assert.equal(response.status, 401);
  const payload = await response.json();
  assert.equal(payload.message, "Invalid email or password");
  assert.equal(payload.token, undefined);
});

test("protected patient routes reject requests without a token", { skip: !baseUrl && "Set TEST_API_URL to a running test API" }, async () => {
  const response = await fetch(new URL("/api/patients", baseUrl));
  assert.equal(response.status, 401);
});
