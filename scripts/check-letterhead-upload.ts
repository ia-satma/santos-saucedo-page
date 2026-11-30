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
import { deletePrivateStudioObject, uploadPrivateStudioObject } from "../server/replitStorage";
import { letterheadObjectKey } from "../server/services/letterheadCatalog";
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
  const image = await fs.readFile("client/public/letterheads/clasica-carta.png");
  const imageResponse = await upload("QA imagen.png", image, "carta");
  assert.equal(imageResponse.status, 201, await imageResponse.clone().text());
  const imageRow = await imageResponse.json(); created.push(imageRow.id);
  const docx = await fs.readFile("/tmp/letterheads-v2.X1oj/Membrete 7 - Columna azul - Oficio.docx");
  const wordResponse = await upload("QA Word.docx", docx, "oficio");
  assert.equal(wordResponse.status, 201, await wordResponse.clone().text());
  const wordRow = await wordResponse.json(); created.push(wordRow.id);
  const wrongFormat = await upload("QA formato inválido.docx", docx, "carta");
  assert.equal(wrongFormat.status, 422);
  const listResponse = await fetch(base + "/api/admin/documents/letterheads", { headers });
  assert.equal(listResponse.status, 200, await listResponse.clone().text());
  const list = await listResponse.json();
  assert(list.some((row: { id: string; format: string }) => row.id === imageRow.id && row.format === "carta"));
  assert(list.some((row: { id: string; format: string }) => row.id === wordRow.id && row.format === "oficio"));
  const preview = await fetch(base + "/api/admin/documents/letterheads/" + wordRow.id + "/preview", { headers });
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get("content-type"), "image/png");
  assert((await preview.arrayBuffer()).byteLength > 100_000);
  console.log("Letterhead upload ok: PNG, DOCX Carta/Oficio, invalid format rejection, persisted list and private preview.");
} finally {
  await Promise.all(created.map(id => deletePrivateStudioObject(letterheadObjectKey(id))));
  if (created.length) await db.delete(letterheadTemplateRecords).where(inArray(letterheadTemplateRecords.id, created));
  if (userId) {
    await db.delete(adminSessions).where(eq(adminSessions.userId, userId));
    await db.delete(adminUsers).where(eq(adminUsers.id, userId));
  }
  if (server.listening) await new Promise<void>(resolve => server.close(() => resolve()));
}
