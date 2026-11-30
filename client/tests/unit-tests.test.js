import test from "node:test";
import assert from "node:assert/strict";
import { buildQueryString, request } from "../src/api/http.js";

test("buildQueryString trims and encodes values while omitting empty values", () => {
  assert.equal(buildQueryString({ search: " Ada Lovelace ", page: 2, blank: "  ", no: null, missing: undefined }), "?search=Ada+Lovelace&page=2");
  assert.equal(buildQueryString(), "");
});

test("request sends method, JSON body, bearer token, and parses JSON", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async (url, options) => {
    assert.equal(url, "http://localhost:5000/api/patients?search=Ada");
    assert.equal(options.method, "POST");
    assert.equal(options.headers.Authorization, "Bearer test-token");
    assert.equal(options.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(options.body), { first_name: "Ada" });
    return new Response(JSON.stringify({ id: 7 }), { status: 201, headers: { "content-type": "application/json" } });
  };
  assert.deepEqual(await request("patients", { method: "POST", params: { search: "Ada" }, body: { first_name: "Ada" }, token: "test-token" }), { id: 7 });
});

test("request parses text and reports server messages and status on failure", async (t) => {
  const originalFetch = globalThis.fetch;
  t.after(() => { globalThis.fetch = originalFetch; });
  globalThis.fetch = async () => new Response("plain response", { status: 200, headers: { "content-type": "text/plain" } });
  assert.equal(await request("status"), "plain response");
  globalThis.fetch = async () => new Response(JSON.stringify({ message: "Denied" }), { status: 403, headers: { "content-type": "application/json" } });
  await assert.rejects(request("private"), (error) => error.message === "Denied" && error.status === 403);
});
