import test from "node:test";
import assert from "node:assert/strict";

const baseUrl = process.env.TEST_API_URL;
test("protected routes reject missing and malformed bearer tokens", { skip: !baseUrl && "Set TEST_API_URL to a running test API" }, async (t) => {
  for (const authorization of [undefined, "Bearer not.a.valid.token"]) {
    await t.test(authorization ?? "missing token", async () => {
      const headers = authorization ? { authorization } : {};
      const response = await fetch(new URL("/api/patients", baseUrl), { headers });
      assert.equal(response.status, 401);
      const payload = await response.json();
      assert.equal(
        payload.message,
        authorization ? "Invalid token" : "Authentication token required",
      );
    });
  }
});
