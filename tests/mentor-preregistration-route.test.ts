import "dotenv/config";
import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "../app/api/preinscriptions/mentor/route";

test("public preregistration rejects cross-origin requests, wrong formats and oversized bodies", async () => {
  const origin = process.env.APP_URL
    ? new URL(process.env.APP_URL).origin
    : "http://localhost:3000";
  const url = `${origin}/api/preinscriptions/mentor`;
  const request = (body: string, headers: Record<string, string> = {}) =>
    new Request(url, {
      method: "POST",
      body,
      headers: { origin, "content-type": "application/json", ...headers },
    });
  assert.equal(
    (await POST(request("{}", { origin: "https://external.example.test" }))).status,
    403,
  );
  assert.equal((await POST(new Request(url, { method: "POST", body: "{}" }))).status, 403);
  assert.equal((await POST(request("{}", { "content-type": "text/plain" }))).status, 415);
  assert.equal((await POST(request("{}", { "content-length": "32769" }))).status, 413);
  // The streaming check also applies without a declared size.
  assert.equal((await POST(request(" ".repeat(32769)))).status, 413);
  const malformed = await POST(request("not JSON"));
  assert.equal(malformed.status, 400);
  assert.equal(malformed.headers.get("cache-control"), "private, no-store");
  assert.deepEqual(await malformed.json(), { error: "Vérifiez les champs du formulaire." });
});
