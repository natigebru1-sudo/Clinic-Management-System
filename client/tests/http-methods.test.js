import { afterEach, it, vi } from "vitest";
import assert from "node:assert/strict";
import { http } from "../src/api/http.js";
import { API_BASE } from "../src/api/http.js";

afterEach(() => vi.unstubAllGlobals());

it("HTTP helpers preserve their verbs and authentication across API requests", async () => {
  const seen = [];
  vi.stubGlobal("fetch", async (_url, options) => {
    seen.push(options);
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
  });
  await http.get("/records", { token: "session" });
  await http.post("/records", { name: "test" }, { token: "session" });
  await http.patch("/records/1", { name: "updated" }, { token: "session" });
  await http.put("/records/1", { name: "replaced" }, { token: "session" });
  await http.delete("/records/1", { token: "session" });
  assert.deepEqual(seen.map(({ method }) => method), ["GET", "POST", "PATCH", "PUT", "DELETE"]);
  assert.ok(seen.every(({ headers }) => headers.Authorization === "Bearer session"));
  assert.equal(API_BASE, (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/+$/, ""));
});
