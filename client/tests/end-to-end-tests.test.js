import test from "node:test";
import assert from "node:assert/strict";

const clientUrl = process.env.TEST_CLIENT_URL;
test("configured client serves its entry page", { skip: !clientUrl && "Set TEST_CLIENT_URL to a running test client" }, async () => {
  const response = await fetch(clientUrl);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /<div id="root"><\/div>/);
  assert.match(html, /\/src\/main\.jsx/);
});
