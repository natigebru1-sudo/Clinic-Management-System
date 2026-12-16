import { afterEach, describe, it, vi } from "vitest";
import assert from "node:assert/strict";
import { API_BASE, buildQueryString, request } from "../src/api/http.js";

afterEach(() => vi.unstubAllGlobals());

describe("HTTP helper", () => {
it("buildQueryString trims and encodes values while omitting empty values", () => {
  assert.equal(buildQueryString({ search: " Ada Lovelace ", page: 2, blank: "  ", no: null, missing: undefined }), "?search=Ada+Lovelace&page=2");
  assert.equal(buildQueryString(), "");
});

it("request sends method, JSON body, bearer token, and parses JSON", async () => {
  vi.stubGlobal("fetch", async (url, options) => {
    assert.equal(url, `${API_BASE}/patients?search=Ada`);
    assert.equal(options.method, "POST");
    assert.equal(options.headers.Authorization, "Bearer test-token");
    assert.equal(options.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(options.body), { first_name: "Ada" });
    return new Response(JSON.stringify({ id: 7 }), { status: 201, headers: { "content-type": "application/json" } });
  });
  assert.deepEqual(await request("patients", { method: "POST", params: { search: "Ada" }, body: { first_name: "Ada" }, token: "test-token" }), { id: 7 });
});

it("request parses text and reports server messages and status on failure", async () => {
  vi.stubGlobal("fetch", async () => new Response("plain response", { status: 200, headers: { "content-type": "text/plain" } }));
  assert.equal(await request("status"), "plain response");
  vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ message: "Denied" }), { status: 403, headers: { "content-type": "application/json" } }));
  await assert.rejects(request("private"), (error) => error.message === "Denied" && error.status === 403);
});
});
