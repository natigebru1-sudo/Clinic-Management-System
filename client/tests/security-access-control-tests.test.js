import test from "node:test";
import assert from "node:assert/strict";
import { request } from "../src/api/http.js";

test("API client does not include credentials in URLs and handles forbidden responses safely", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  let requestedUrl;
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return new Response(JSON.stringify({ message: "Forbidden" }), { status: 403, headers: { "content-type": "application/json" } });
  };
  await assert.rejects(request("/private", { token: "sensitive-token" }), (error) => error.status === 403 && error.message === "Forbidden");
  assert.doesNotMatch(requestedUrl, /sensitive-token|token=/i);
});
