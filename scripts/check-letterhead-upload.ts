import "dotenv/config";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import express from "express";
import crypto from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { adminSessions, adminUsers, letterheadTemplateRecords } from "../shared/schema";
import { hashPassword, hashSessionToken } from "../server/auth";
import { db } from "../server/db";
import { registerRoutes } from "../server/routes";
import { deletePrivateStudioObject } from "../server/replitStorage";
import { letterheadObjectKey } from "../server/services/letterheadCatalog";
import { createBrandedDocx } from "../server/services/documentGenerator";
import fs from "node:fs/promises";

assert(["localhost", "127.0.0.1", "[::1]"].includes(new URL(process.env.DATABASE_URL!).hostname));
assert(!process.env.REPLIT_APP_STORAGE_BUCKET_ID && !process.env.APP_STORAGE_BUCKET_ID);
process.env.NODE_ENV = "development";
process.env.ENABLE_APP_AGENTS = "false";

const app = express();
app.use(express.json({ limit: "1mb" }));
const server = createServer(app);
let userId = "";
let token = "";
const created: string[] = [];

try {
  const username = "qa-letterhead-" + Date.now();
  const [user] = await db.insert(adminUsers).values({
    username, email: username + "@localhost.test", passwordHash: await hashPassword("qa-only-password"), role: "super_admin", isActive: true,
  }).returning();
  userId = user.id;
  token = crypto.randomUUID();
  await db.insert(adminSessions).values({ userId, token: hashSessionToken(token), expiresAt: new Date(Date.now() + 3_600_000) });
  await registerRoutes(server, app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert(address && typeof address === "object");
  const base = `http://127.0.0.1:${address.port}`;
  const headers = { Authorization: `Bearer ${token}` };
  const upload = async (name: string, bytes: Buffer, format: string) => {
    const body = new FormData();
    body.append("label", name);
    body.append("format", format);
    body.append("file", new Blob([bytes], { type: name.endsWith(".docx") ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "image/png" }), name);
    return fetch(base + "/api/admin/documents/letterheads/upload", { method: "POST", headers, body });
  };
  const rows: { id: string; format: string }[] = [];
  for (const format of ["carta", "oficio"] as const) {
    const image = await fs.readFile(`client/public/letterheads/clasica-${format}.png`);
    const docx = await createBrandedDocx({ title: "", sourceText: "", mode: "preserve", template: `columna-azul-${format}` });
    for (const [extension, bytes] of [["png", image], ["docx", docx]] as const) {
      const response = await upload(`QA ${format}.${extension}`, bytes, format);
      assert.equal(response.status, 201, await response.clone().text());
      const row = await response.json();
      created.push(row.id);
      rows.push(row);
      assert.equal(row.format, format);
      const previewUrl = base + "/api/admin/documents/letterheads/" + row.id + "/preview";
      assert.equal((await fetch(previewUrl)).status, 401, "Letterhead previews require a session");
      const preview = await fetch(previewUrl, { headers });
      assert.equal(preview.status, 200);
      assert.equal(preview.headers.get("content-type"), "image/png");
      assert.match(preview.headers.get("cache-control") || "", /private, no-store/);
      assert((await preview.arrayBuffer()).byteLength > 100_000);
    }
  }
  const docx = await createBrandedDocx({ title: "", sourceText: "", mode: "preserve", template: "columna-azul-oficio" });
  const wrongFormat = await upload("QA formato inválido.docx", docx, "carta");
  assert.equal(wrongFormat.status, 422);
  const listResponse = await fetch(base + "/api/admin/documents/letterheads", { headers });
  assert.equal(listResponse.status, 200, await listResponse.clone().text());
  const list = await listResponse.json();
  for (const expected of rows) {
    assert(list.some((row: { id: string; format: string }) => row.id === expected.id && row.format === expected.format));
  }
  console.log("Letterhead upload ok: PNG and DOCX in Carta/Oficio, invalid format rejection, persisted list and authenticated private previews.");
} finally {
  await Promise.all(created.map(id => deletePrivateStudioObject(letterheadObjectKey(id))));
  if (created.length) await db.delete(letterheadTemplateRecords).where(inArray(letterheadTemplateRecords.id, created));
  if (userId) {
    await db.delete(adminSessions).where(eq(adminSessions.userId, userId));
    await db.delete(adminUsers).where(eq(adminUsers.id, userId));
  }
  if (server.listening) await new Promise<void>(resolve => server.close(() => resolve()));
}
