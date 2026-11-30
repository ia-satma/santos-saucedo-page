import type { Express, RequestHandler } from "express";
import multer from "multer";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { desc, eq } from "drizzle-orm";
import { z } from "zod/v3";
import {
  defaultLetterheadMargins, MAX_LETTERHEAD_MB, type LetterheadFormat,
} from "@shared/letterheadTemplates";
import { letterheadTemplateRecords } from "@shared/schema";
import { authMiddleware, requirePermission } from "../auth";
import { db } from "../db";
import { deletePrivateStudioObject, downloadPrivateStudioObject, uploadPrivateStudioObject } from "../replitStorage";
import { InvalidLetterhead, normalizeLetterhead } from "../services/letterheadArtwork";
import { letterheadObjectKey, letterheadSummary } from "../services/letterheadCatalog";
import { scanFileForMalware } from "../security/uploads";

const route = "/api/admin/documents/letterheads";
const receive = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_LETTERHEAD_MB * 1024 * 1024, files: 1, fields: 4 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname || "").toLowerCase();
    if ([".png", ".jpg", ".jpeg", ".webp", ".docx"].includes(extension)) return callback(null, true);
    callback(new Error("Formato no admitido"));
  },
}).single("file");

const metadataSchema = z.object({
  label: z.string().trim().min(1).max(120),
  format: z.enum(["carta", "oficio"]),
}).strict();

const receiveFile: RequestHandler = (req, res, next) => {
  receive(req, res, error => {
    if (!error) return next();
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      return res.status(413).json({ error: "El diseño supera el máximo de " + MAX_LETTERHEAD_MB + " MB." });
    }
    return res.status(415).json({ error: "Usa una imagen PNG, JPG o WebP, o un archivo Word DOCX." });
  });
};

const toFormat = (value: string): LetterheadFormat => value === "oficio" ? "oficio" : "carta";

function asResponse(row: typeof letterheadTemplateRecords.$inferSelect) {
  return { ...letterheadSummary(row), format: row.format, previewUrl: route + "/" + row.id + "/preview" };
}

export function registerLetterheadRoutes(app: Express) {
  app.get(route, authMiddleware, requirePermission("agents"), async (_req, res) => {
    res.setHeader("Cache-Control", "private, no-store");
    const rows = await db.select().from(letterheadTemplateRecords).orderBy(desc(letterheadTemplateRecords.createdAt));
    res.json(rows.map(asResponse));
  });

  app.get(route + "/:id/preview", authMiddleware, requirePermission("agents"), async (req, res) => {
    const [row] = await db.select().from(letterheadTemplateRecords).where(eq(letterheadTemplateRecords.id, req.params.id)).limit(1);
    if (!row) return res.status(404).end();
    const bytes = await downloadPrivateStudioObject(letterheadObjectKey(row.id));
    if (!bytes) return res.status(404).end();
    res.set({ "Cache-Control": "private, no-store", "Content-Type": "image/png", "X-Content-Type-Options": "nosniff" }).end(bytes);
  });

  app.post(route + "/upload", authMiddleware, requirePermission("agents"), receiveFile, async (req, res) => {
    const metadata = metadataSchema.safeParse(req.body);
    const file = req.file;
    if (!metadata.success) return res.status(400).json({ error: "Indica un nombre y un formato válido." });
    if (!file) return res.status(400).json({ error: "Selecciona una imagen o un archivo Word." });
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "santos-letterhead-"));
    const tempPath = path.join(tempDir, "upload.bin");
    try {
      await fs.writeFile(tempPath, file.buffer);
      await scanFileForMalware(tempPath);
      const format = toFormat(metadata.data.format);
      const extension = path.extname(file.originalname || "").toLowerCase().slice(1);
      const artwork = await normalizeLetterhead(file.buffer, extension, format, defaultLetterheadMargins);
      const id = "custom-" + crypto.randomBytes(9).toString("hex");
      await uploadPrivateStudioObject(letterheadObjectKey(id), artwork.bytes);
      const [saved] = await db.insert(letterheadTemplateRecords).values({
        id, label: metadata.data.label, format: artwork.format, margins: artwork.margins, createdBy: req.adminUser?.id || null,
      }).returning();
      return res.status(201).json(asResponse(saved));
    } catch (error) {
      if (error instanceof InvalidLetterhead) return res.status(422).json({ error: error.message });
      console.error("[letterheads] Falló la carga del diseño", error instanceof Error ? error.name : "unknown");
      return res.status(503).json({ error: "No se pudo validar o guardar el diseño." });
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
    }
  });

  app.delete(route + "/:id", authMiddleware, requirePermission("agents"), async (req, res) => {
    const [row] = await db.select().from(letterheadTemplateRecords).where(eq(letterheadTemplateRecords.id, req.params.id)).limit(1);
    if (!row) return res.status(404).json({ error: "Diseño no encontrado." });
    await deletePrivateStudioObject(letterheadObjectKey(row.id));
    await db.delete(letterheadTemplateRecords).where(eq(letterheadTemplateRecords.id, row.id));
    res.json({ ok: true });
  });
}
