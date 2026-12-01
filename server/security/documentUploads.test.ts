import assert from "node:assert/strict";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import express from "express";
import JSZip from "jszip";
import { PDFDocument, StandardFonts } from "pdf-lib";

process.env.DATABASE_URL = "postgresql://isolated:isolated@127.0.0.1:1/isolated";
process.env.NODE_ENV = "test";
process.env.CLAMAV_REQUIRED = "false";
process.env.AI_INTEGRATIONS_GEMINI_API_KEY = "isolated-unused-key";
delete process.env.REPL_ID;
delete process.env.REPLIT_DEPLOYMENT;
delete process.env.REPLIT_ENVIRONMENT;
delete process.env.REPLIT_APP_STORAGE_BUCKET_ID;
delete process.env.APP_STORAGE_BUCKET_ID;
delete process.env.SS_PERSISTENT_MEDIA_REQUIRED;

const { storage } = await import("../storage");
const { registerAgentAssetHistoryRoutes } = await import("../routes/agentAssetHistoryRoutes");
const { hydratePresentationInput } = await import("../media/presentationInputs");
const { extractText } = await import("../services/documentText");
const marker = "MARCA FINAL DEL DOCUMENTO";

async function docxFixture() {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>');
  zip.file("word/document.xml", `<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${marker}</w:t></w:r></w:p></w:body></w:document>`);
  return zip.generateAsync({ type: "nodebuffer" });
}

async function pptxFixture() {
  const zip = new JSZip();
  zip.file("[Content_Types].xml", '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>');
  zip.file("ppt/presentation.xml", '<?xml version="1.0"?><p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"/>');
  zip.file("ppt/slides/slide1.xml", `<?xml version="1.0"?><p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:t>${marker}</a:t></p:sld>`);
  return zip.generateAsync({ type: "nodebuffer" });
}

async function pdfFixture(text = marker) {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage();
  if (text) page.drawText(text, { font: await pdf.embedFont(StandardFonts.Helvetica), size: 11 });
  return Buffer.from(await pdf.save());
}

test("shared document upload preserves readable inputs and rejects unusable files before generation", async t => {
  t.mock.method(storage, "getAdminSession", async (token: string) => ({ userId: token, expiresAt: new Date(Date.now() + 60_000) }));
  t.mock.method(storage, "getAdminUser", async (id: string) => ({ id, isActive: true, role: id === "document-editor" ? "super_admin" : "viewer" }));
  const app = express();
  registerAgentAssetHistoryRoutes(app);
  const listener = app.listen(0, "127.0.0.1");
  await new Promise<void>(resolve => listener.once("listening", resolve));
  const base = `http://127.0.0.1:${(listener.address() as AddressInfo).port}`;
  const uploadedFiles: string[] = [];

  async function upload(name: string, bytes: Buffer, type = "application/octet-stream", token = "document-editor") {
    const body = new FormData();
    body.append("file", new Blob([new Uint8Array(bytes)], { type }), name);
    const response = await fetch(`${base}/api/admin/presentations/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body,
    });
    if (response.ok) {
      const document = await response.clone().json();
      if (/^private:presentations\/[a-f0-9]{32}\.[a-z0-9]{1,5}$/.test(document.url)) {
        uploadedFiles.push(path.join(process.cwd(), "private_uploads", "presentation-inputs", document.url.split("/").at(-1)));
      }
    }
    return response;
  }

  try {
    assert.equal((await upload("qa.txt", Buffer.from(marker), "text/plain", "")).status, 401);
    assert.equal((await upload("qa.txt", Buffer.from(marker), "text/plain", "document-viewer")).status, 403);

    const fixtures = [
      { name: "qa.txt", bytes: Buffer.from(marker), type: "text/plain" },
      { name: "qa.md", bytes: Buffer.from(`# Referencia\n\n${marker}`), type: "application/octet-stream" },
      { name: "qa.tex", bytes: Buffer.from(String.raw`\documentclass{article}
\usepackage[utf8]{inputenc}
\begin{document}
\section{Contrato laboral}
La cláusula \textbf{confidencialidad} tiene vigencia de \emph{doce meses}.
` + marker + String.raw`
\end{document}`), type: "application/octet-stream" },
      { name: "qa.pdf", bytes: await pdfFixture(), type: "application/pdf" },
      { name: "qa.docx", bytes: await docxFixture(), type: "application/octet-stream" },
      { name: "qa.pptx", bytes: await pptxFixture(), type: "application/octet-stream" },
      { name: "Análisis y revisión.txt", bytes: Buffer.from(marker), type: "text/plain" },
      { name: "documento-" + "a".repeat(200) + ".docx", bytes: await docxFixture(), type: "application/octet-stream" },
    ];
    for (const fixture of fixtures) {
      await t.test(`uploads and extracts ${fixture.name}`, async () => {
        const response = await upload(fixture.name, fixture.bytes, fixture.type);
        assert.equal(response.status, 200, `${fixture.name}: ${await response.clone().text()}`);
        assert.match(response.headers.get("cache-control") || "", /private, no-store/);
        const document = await response.json();
        assert.match(document.url, /^private:presentations\/[a-f0-9]{32}\.[a-z0-9]{1,5}$/);
        if (fixture.name.length <= 180) assert.equal(document.name, fixture.name, "The original Unicode filename survives upload");
        else {
          assert(document.name.length <= 180, "Long filenames respect the downstream field limit");
          assert(document.name.endsWith(".docx"), "Truncation preserves the parser extension");
        }
        const file = await hydratePresentationInput(document.url);
        assert.deepEqual(await readFile(file), fixture.bytes, "Hydration preserves the uploaded file");
        const extracted = await extractText(file, document.name, { rejectOverLimit: true, maxChars: 2_000_000 });
        assert.equal(extracted.ok, true, `${fixture.name}: ${extracted.note}`);
        assert(extracted.text.includes(marker), `${fixture.name} retains the final source marker`);
        if (fixture.name.endsWith(".tex")) {
          for (const text of ["Contrato laboral", "confidencialidad", "doce meses"]) assert(extracted.text.includes(text), `LaTeX retains ${text}`);
          for (const metadata of ["article", "inputenc"]) assert(!extracted.text.includes(metadata), `LaTeX removes ${metadata} metadata`);
        }
      });
    }

    for (const extension of ["doc", "ppt"]) {
      await t.test(`rejects legacy ${extension} before accepting the upload`, async () => {
        const response = await upload(`legacy.${extension}`, Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
        assert.equal(response.status, 415, `${extension} requires conversion before upload succeeds`);
        assert.match((await response.json()).error, new RegExp(`${extension}x`, "i"));
      });
    }
    await t.test("rejects fake, truncated and blank PDFs", async () => {
      for (const bytes of [Buffer.from("not a PDF"), Buffer.from("%PDF-1.7\ntruncated"), await pdfFixture("")]) {
        const response = await upload("unreadable.pdf", bytes, "application/pdf");
        assert([400, 422].includes(response.status), `Unreadable PDF returned ${response.status}`);
        assert.equal(typeof (await response.json()).error, "string");
      }
    });
    await t.test("rejects an empty input", async () => {
      const empty = await upload("empty.txt", Buffer.alloc(0), "text/plain");
      assert([400, 422].includes(empty.status), "An empty input cannot be accepted as usable material");
    });
  } finally {
    await new Promise<void>((resolve, reject) => listener.close(error => error ? reject(error) : resolve()));
    await Promise.all(uploadedFiles.map(file => rm(file, { force: true })));
  }
});
