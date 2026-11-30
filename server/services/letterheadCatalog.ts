import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import {
  getBuiltInLetterheadTemplate, type LetterheadTemplate,
} from "@shared/letterheadTemplates";
import type { LetterheadTemplateRecord } from "@shared/schema";
import { letterheadTemplateRecords } from "@shared/schema";
import { db } from "../db";
import { downloadPrivateStudioObject } from "../replitStorage";
import type { LetterheadArtwork } from "./letterheadArtwork";

export const letterheadEndpoint = "/api/admin/documents/letterheads";

export function letterheadObjectKey(id: string) {
  return "private/studio/letterhead-" + id + ".png";
}

export function letterheadSummary({ id, label, format }: LetterheadTemplateRecord): LetterheadTemplate {
  return { id, label, format, previewUrl: letterheadEndpoint + "/" + id + "/preview" };
}

export async function readLetterhead(template: string | LetterheadTemplateRecord): Promise<LetterheadArtwork> {
  if (typeof template !== "string") {
    const bytes = await downloadPrivateStudioObject(letterheadObjectKey(template.id));
    if (!bytes) throw new Error("Missing stored letterhead artwork");
    return { bytes, format: template.format, margins: template.margins };
  }

  const design = getBuiltInLetterheadTemplate(template);
  if (!design) {
    const [record] = await db.select().from(letterheadTemplateRecords).where(eq(letterheadTemplateRecords.id, template)).limit(1);
    if (!record) throw new Error("Unknown letterhead");
    const bytes = await downloadPrivateStudioObject(letterheadObjectKey(record.id));
    if (!bytes) throw new Error("Missing stored letterhead artwork");
    return { bytes, format: record.format, margins: record.margins };
  }
  const roots = process.env.NODE_ENV === "production"
    ? ["dist/public", "client/public"]
    : ["client/public", "dist/public"];
  for (const root of roots) {
    try {
      const bytes = await fs.readFile(path.join(process.cwd(), root, "letterheads", design.id + ".png"));
      return { bytes, format: design.format, margins: design.margins };
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
  }
  throw new Error("Missing bundled letterhead artwork");
}
