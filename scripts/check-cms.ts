import "dotenv/config";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import express from "express";
import { eq } from "drizzle-orm";
import { db } from "../server/db";
import { registerRoutes } from "../server/routes";
import {
  adminUsers,
  adminSessions,
  siteConfig,
  mediaItems,
} from "../shared/schema";
import { cmsDefaults, validateCmsValue, mergeCms } from "../shared/cms";
import { serializeCmsText } from "../shared/cmsText";
import { hashPassword, hashSessionToken } from "../server/auth";
import { isNamedOnTeamPage } from "../shared/teamVisibility";
import { isPublicMediaKey } from "../server/replitStorage";
import { initializeAgents } from "../server/agents";

// This test touches only the developer's local database and restores every config row.
assert(
  ["localhost", "127.0.0.1", "[::1]"].includes(
    new URL(process.env.DATABASE_URL!).hostname,
  ),
  "CMS integration checks require a local database",
);
assert(
  !process.env.REPLIT_APP_STORAGE_BUCKET_ID &&
    !process.env.APP_STORAGE_BUCKET_ID,
  "CMS checks require local media storage",
);
process.env.ENABLE_APP_AGENTS = "false";
const app = express();
app.use(express.json({ limit: "1mb" }));
const http = createServer(app);
let base = "";
const suffix = randomUUID();
const userIds: string[] = [];
const tokens: Record<string, string> = {};
const uploaded: { id: string; path: string }[] = [];
const backup = new Map<string, any>();
let code = 0;
async function call(
  method: string,
  url: string,
  data?: unknown,
  role?: string,
) {
  const r = await fetch(base + url, {
    method,
    headers: {
      ...(data ? { "Content-Type": "application/json" } : {}),
      ...(role ? { Authorization: `Bearer ${tokens[role]}` } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  let body: any;
  try {
    body = await r.json();
  } catch {}
  return { status: r.status, body };
}
try {
  for (const [key, data] of Object.entries(cmsDefaults))
    assert.deepEqual(
      validateCmsValue(key as any, data),
      [],
      `Invalid defaults: ${key}`,
    );
  assert.equal(isPublicMediaKey("public/media/test.png"), true);
  assert.equal(isPublicMediaKey("public/../private/file"), false);
  assert.equal(isPublicMediaKey("public/media/a/../../x"), false);
  assert.equal(
    isNamedOnTeamPage({ slug: "new-partner", isPartner: true, isPublic: true }),
    true,
  );
  assert.equal(
    isNamedOnTeamPage({
      slug: "enrique-santos-arce",
      isPartner: true,
      isPublic: false,
    }),
    false,
  );
  assert.deepEqual(
    mergeCms(
      { text: "approved", render: () => true },
      { text: "edited", __proto__: { polluted: true } },
    ).text,
    "edited",
  );
  await registerRoutes(http, app);
  // The production bootstrap registers agents before CMS writes enqueue audits.
  // Mirror that order here so the integration test exercises the real queue path
  // and does not turn expected registrations into noisy warning output.
  await initializeAgents();
  app.use((e: any, _req: any, res: any, _next: any) =>
    res.status(400).json({ error: e.message }),
  );
  await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
  const address = http.address() as any;
  base = `http://127.0.0.1:${address.port}`;
  for (const role of ["editor", "viewer"]) {
    const [u] = await db
      .insert(adminUsers)
      .values({
        email: `cms-${role}-${suffix}@example.test`,
        username: `cms-${role}-${suffix}`,
        passwordHash: await hashPassword("local-test-" + suffix),
        role,
        isActive: true,
      })
      .returning();
    userIds.push(u.id);
    tokens[role] = randomUUID();
    await db
      .insert(adminSessions)
      .values({
        userId: u.id,
        token: hashSessionToken(tokens[role]),
        expiresAt: new Date(Date.now() + 600000),
      });
  }
  assert.equal((await call("GET", "/api/admin/site-config/home")).status, 401);
  // The new consultation role may read configuration, but cannot write it.
  assert.equal((await call("PUT", "/api/admin/site-config/home", {}, "viewer")).status, 403);
  assert.equal(
    (await call("GET", "/api/admin/site-config/home", undefined, "viewer"))
      .status,
    200,
  );
  assert.equal(
    (
      await call(
        "GET",
        "/api/admin/site-config/not-allowed",
        undefined,
        "editor",
      )
    ).status,
    404,
  );
  const key = "editorial.home";
  const [old] = await db
    .select()
    .from(siteConfig)
    .where(eq(siteConfig.key, key));
  backup.set(key, old);
  const before = await call(
    "GET",
    "/api/admin/site-config/home",
    undefined,
    "editor",
  );
  assert.equal(before.status, 200);
  const next = structuredClone(before.body.content);
  next.es.hero.tagline = "Prueba de conexión del CMS";
  const saved = await call(
    "PUT",
    "/api/admin/site-config/home",
    { content: next, revision: before.body.revision },
    "editor",
  );
  assert.equal(saved.status, 200, JSON.stringify(saved.body));
  const read = await call("GET", "/api/site-config");
  assert.equal(read.body.home.es.hero.tagline, "Prueba de conexión del CMS");
  assert.equal(read.body.home.previous, undefined);
  const conflict = await call(
    "PUT",
    "/api/admin/site-config/home",
    { content: next, revision: before.body.revision },
    "editor",
  );
  assert.equal(conflict.status, 409);
  const bad = { ...next, unknownField: "should fail" };
  assert.equal(
    (
      await call(
        "PUT",
        "/api/admin/site-config/home",
        { content: bad, revision: saved.body.revision },
        "editor",
      )
    ).status,
    400,
  );
  const injected = structuredClone(cmsDefaults.media) as any;
  injected.hero.videoDesktop = "javascript:alert(1)";
  assert(validateCmsValue("media", injected).length > 0);
  assert.equal(
    (await call("GET", "/api/admin/contact-submissions")).status,
    401,
  );
  assert.equal(
    (await call("GET", "/api/admin/newsletter-subscribers")).status,
    401,
  );
  assert.equal((await call("GET", "/api/jobs")).status, 200);
  // A real image traverses multipart upload, local storage, media row and public serving.
  const image = await import("node:fs/promises").then((fs) =>
    fs.readFile("client/public/favicon.png"),
  );
  const form = new FormData();
  form.append("file", new Blob([image], { type: "image/png" }), "test.svg");
  const upload = await fetch(base + "/api/admin/media/upload", {
    method: "POST",
    headers: { Authorization: `Bearer ${tokens.editor}` },
    body: form,
  });
  const item = await upload.json();
  assert.equal(upload.status, 201, JSON.stringify(item));
  assert(item.path.endsWith(".png"));
  uploaded.push({ id: item.id, path: item.path });
  const download = await fetch(base + item.path);
  assert.equal(download.status, 200);
  const sanitized = Buffer.from(await download.arrayBuffer());
  assert.equal(
    (await (await import("sharp")).default(sanitized).metadata()).format,
    "png",
  );
  assert.equal(
    (await (await import("sharp")).default(sanitized).metadata()).width,
    (await (await import("sharp")).default(image).metadata()).width,
  );
  const range = await fetch(base + item.path, {
    headers: { Range: "bytes=0-7" },
  });
  assert.equal(range.status, 206);
  assert.equal((await range.arrayBuffer()).byteLength, 8);
  const fake = new FormData();
  fake.append(
    "file",
    new Blob(['<svg onload="alert(1)"></svg>'], { type: "image/png" }),
    "fake.png",
  );
  assert.equal(
    (
      await fetch(base + "/api/admin/media/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${tokens.editor}` },
        body: fake,
      })
    ).status,
    400,
  );
  const broken = new FormData();
  broken.append(
    "file",
    new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0])], {
      type: "image/png",
    }),
    "broken.png",
  );
  assert.equal(
    (
      await fetch(base + "/api/admin/media/upload", {
        method: "POST",
        headers: { Authorization: `Bearer ${tokens.editor}` },
        body: broken,
      })
    ).status,
    400,
  );
  // A fresh read proves persistence and includes the last version for restoration.
  const again = await call(
    "GET",
    "/api/admin/site-config/home",
    undefined,
    "editor",
  );
  assert.equal(again.body.content.es.hero.tagline, "Prueba de conexión del CMS");
  assert.equal(typeof again.body.content.es.hero.tagline, "string");
  for (const section of ["home", "about"] as const) {
    const rowKey = `editorial.${section}`;
    if (!backup.has(rowKey)) backup.set(rowKey, (await db.select().from(siteConfig).where(eq(siteConfig.key, rowKey)))[0]);
    const current = await call("GET", `/api/admin/site-config/${section}`, undefined, "editor");
    const formatted = serializeCmsText([{ tag: "p", attrs: { "data-ss-align": "center" }, children: [{ tag: "span", attrs: { "data-ss-font": "serif" }, children: [{ tag: "em", attrs: {}, children: [`CMS ${section} ${suffix}`] }] }] }]);
    const draft = structuredClone(current.body.content);
    const title = (content: any, language = "es") => section === "home" ? (content ?? cmsDefaults[section])[language].firma.title : (content ?? cmsDefaults[section])[language].title;
    for (const language of ["es", "en"]) {
      if (section === "home") draft[language].firma.title = formatted;
      else draft[language].title = formatted;
    }
    const publishedBefore = (await call("GET", "/api/site-config")).body[section];
    const draftSaved = await call("PUT", "/api/admin/site-config-bundle", { sections: [{ section, content: draft, revision: current.body.revision }] }, "editor");
    assert.equal(draftSaved.status, 200, JSON.stringify(draftSaved.body));
    const persisted = await call("GET", `/api/admin/site-config/${section}`, undefined, "editor");
    assert.equal(title(persisted.body.content), formatted);
    assert.equal(title(persisted.body.content, "en"), formatted);
    assert.equal(title((await call("GET", "/api/site-config")).body[section]), title(publishedBefore), "Draft formatting must remain private");
    const invalid = structuredClone(draft);
    if (section === "home") invalid.es.firma.alt = formatted;
    else invalid.es.title = '<span data-ss-text="1"><script>alert(1)</script></span>';
    assert.equal((await call("PUT", "/api/admin/site-config-bundle", { sections: [{ section, content: invalid, revision: persisted.body.revision }] }, "editor")).status, 400);
    const published = await call("POST", "/api/admin/site-config-bundle/publish", { sections: [{ section, revision: persisted.body.revision }] }, "editor");
    assert.equal(published.status, 200, JSON.stringify(published.body));
    assert.equal(title((await call("GET", "/api/site-config")).body[section]), formatted);
    const restored = await call("PUT", "/api/admin/site-config-bundle", { sections: [{ section, content: draftSaved.body.sections[section].previous, revision: published.body.sections[section].revision }] }, "editor");
    assert.equal(restored.status, 200, JSON.stringify(restored.body));
    const restoredRead = await call("GET", `/api/admin/site-config/${section}`, undefined, "editor");
    assert.deepEqual(restoredRead.body.content, draftSaved.body.sections[section].previous);
    assert.equal(title((await call("GET", "/api/site-config")).body[section]), formatted, "Restoration must load a draft until published");
  }
  console.log(
    "CMS integration: defaults, RBAC, persistence, conflicts, validation, multipart media, integrity, video ranges, private inbox, public jobs and formatted home/about draft/publish/restore passed.",
  );
} catch (error) {
  console.error(error);
  code = 1;
} finally {
  for (const file of uploaded) {
    await db.delete(mediaItems).where(eq(mediaItems.id, file.id));
    const key = file.path.startsWith("/media/public/media/")
      ? file.path.slice(7)
      : null;
    if (key)
      await import("node:fs/promises").then((fs) =>
        fs.unlink("uploads/" + key).catch(() => {}),
      );
  }
  for (const [key, old] of backup) {
    if (old)
      await db
        .update(siteConfig)
        .set({
          value: old.value,
          valueEs: old.valueEs,
          type: old.type,
          category: old.category,
          description: old.description,
          updatedAt: old.updatedAt,
        })
        .where(eq(siteConfig.key, key));
    else await db.delete(siteConfig).where(eq(siteConfig.key, key));
  }
  for (const id of userIds) {
    await db.delete(adminSessions).where(eq(adminSessions.userId, id));
    await db.delete(adminUsers).where(eq(adminUsers.id, id));
  }
  http.close();
  process.exit(code);
}
