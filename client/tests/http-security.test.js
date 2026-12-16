import { afterEach, it, vi } from "vitest";
import assert from "node:assert/strict";
import { request } from "../src/api/http.js";

afterEach(() => vi.unstubAllGlobals());

it("API client does not include credentials in URLs and handles forbidden responses safely", async () => {
  let requestedUrl;
  vi.stubGlobal("fetch", async (url) => {
    requestedUrl = String(url);
    return new Response(JSON.stringify({ message: "Forbidden" }), { status: 403, headers: { "content-type": "application/json" } });
  });
  await assert.rejects(request("/private", { token: "sensitive-token" }), (error) => error.status === 403 && error.message === "Forbidden");
  assert.doesNotMatch(requestedUrl, /sensitive-token|token=/i);
});
