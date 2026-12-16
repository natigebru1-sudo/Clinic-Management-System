import test from "node:test";
import assert from "node:assert/strict";

test("login endpoint rate limits the eleventh request from one client", {
  skip: !process.env.TEST_API_URL && "Run through npm run test:api",
}, async () => {
  const baseUrl = process.env.TEST_API_URL;
  for (let attempt = 1; attempt <= 10; attempt += 1) {
    const response = await fetch(new URL("/api/auth/login", baseUrl), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "rate-limit-test@example.invalid",
        password: "incorrect-test-password",
      }),
    });
    assert.equal(response.status, 401, `attempt ${attempt}`);
  }

  const limited = await fetch(new URL("/api/auth/login", baseUrl), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: "rate-limit-test@example.invalid",
      password: "incorrect-test-password",
    }),
  });
  assert.equal(limited.status, 429);
  assert.equal(
    (await limited.json()).message,
    "Too many login attempts, please try again later",
  );
});
