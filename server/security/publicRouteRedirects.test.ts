import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { once } from "node:events";
import express from "express";
import { publicRouteAliases } from "@shared/publicRoutes";

test("Express redirects nested aliases before their parent and preserves queries", async t => {
  // Exercise the actual registration block without loading databases, workers or
  // private CMS routes from registerRoutes. Duplicating the redirect logic here
  // would miss the registration-order regression this test protects against.
  const source = await readFile(new URL("../routes.ts", import.meta.url), "utf8");
  const start = source.indexOf("  for (const { internal, spanish } of ");
  const end = source.indexOf("\n  // Orígenes admitidos", start);
  assert(start >= 0 && end > start, "Spanish alias registration block must be identifiable");
  const app = express();
  new Function("app", "publicRouteAliases", source.slice(start, end))(app, publicRouteAliases);
  app.use((_req, res) => { res.sendStatus(404); });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => { server.closeAllConnections(); server.close(); });
  const address = server.address();
  assert(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  for (const [path, destination] of [
    ["/es/careers/interns", "/es/pasantias"],
    ["/es/careers/interns?utm_source=qa&lang=en", "/es/pasantias?utm_source=qa&lang=en"],
    ["/es/careers", "/es/carreras"],
    ["/es/practice-groups/laboral?qa=1", "/es/practicas/laboral?qa=1"],
  ]) {
    const response = await fetch(origin + path, { redirect: "manual" });
    assert.equal(response.status, 301, path);
    assert.equal(response.headers.get("location"), destination, path);
    await response.arrayBuffer();
  }
});
