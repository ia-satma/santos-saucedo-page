import { load } from "cheerio";
import JSZip from "jszip";
import sharp from "sharp";
import {
  letterheadFormats, letterheadWidth, MAX_LETTERHEAD_MB,
  type LetterheadFormat, type LetterheadMargins,
} from "@shared/letterheadTemplates";
import { matchesPublicMediaSignature } from "../security/uploads";

const twipsPerPoint = 20;
const emuPerPoint = 12_700;
const maxImageBytes = MAX_LETTERHEAD_MB * 1024 * 1024;
const imageMimes: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
};

export type LetterheadArtwork = {
  bytes: Buffer;
  format: LetterheadFormat;
  margins: LetterheadMargins;
};

export class InvalidLetterhead extends Error {}

function wordLayoutError() {
  return new InvalidLetterhead(
    "Usa un DOCX en Carta u Oficio con el diseño como una sola imagen de página completa en el encabezado. También puedes exportar el diseño como PNG.",
  );
}

async function wordPart(archive: JSZip, name: string, limit = 256 * 1024) {
  const part = archive.file(name);
  if (!part || (part.unsafeOriginalName && part.unsafeOriginalName !== name)) throw wordLayoutError();
  const declaredSize = Number((part as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize || 0);
  if (declaredSize > limit) throw new InvalidLetterhead("El diseño dentro del Word excede el tamaño admitido.");
  const bytes = await part.async("nodebuffer");
  if (bytes.length > limit) throw new InvalidLetterhead("El diseño dentro del Word excede el tamaño admitido.");
  return bytes;
}

async function readWordArtwork(bytes: Buffer): Promise<{ bytes: Buffer; mime: string; format: LetterheadFormat; margins: LetterheadMargins }> {
  // shortcut: Word import uses a full-page raster header; convert other layouts to an image.
  const archive = await JSZip.loadAsync(bytes, { createFolders: false }).catch(() => {
    throw new InvalidLetterhead("El archivo no se pudo abrir como Word (.docx).");
  });
  const entries = Object.values(archive.files);
  if (!archive.file("[Content_Types].xml") || entries.length > 400 ||
      entries.some(entry => {
        const normalized = entry.name.replace(/\\/g, "/");
        return normalized.startsWith("/") || normalized.split("/").includes("..") ||
          /(^|\/)vbaProject\.bin$/i.test(normalized) || /\.(exe|dll|js|html?|svg)$/i.test(normalized);
      })) throw wordLayoutError();

  async function xmlPart(name: string) {
    const xml = (await wordPart(archive, name)).toString("utf8");
    if (/<!DOCTYPE/i.test(xml)) throw wordLayoutError();
    return load(xml, { xml: true });
  }

  async function internalTarget(part: string, id: string | undefined, kind: string, allowed: RegExp) {
    if (!id) throw wordLayoutError();
    const relationships = await xmlPart(part);
    const matches = relationships("Relationship").filter((_, entry) => relationships(entry).attr("Id") === id);
    const target = matches.attr("Target")?.replace(/^\/word\//, "");
    if (matches.length !== 1 || !matches.attr("Type")?.endsWith("/" + kind) ||
        matches.attr("TargetMode") || !target || !allowed.test(target)) throw wordLayoutError();
    return target;
  }

  const document = await xmlPart("word/document.xml");
  const sections = document("w\\:sectPr");
  const section = document("w\\:body > w\\:sectPr");
  const size = section.children("w\\:pgSz");
  const pageHeight = Number(size.attr("w:h")) / twipsPerPoint;
  const format = pageHeight === letterheadFormats.carta.height ? "carta"
    : pageHeight === letterheadFormats.oficio.height ? "oficio" : null;
  if (sections.length !== 1 || section.length !== 1 || !format ||
      Number(size.attr("w:w")) !== letterheadWidth * twipsPerPoint ||
      section.children("w\\:headerReference").length !== 1 ||
      section.children("w\\:footerReference, w\\:titlePg").length) throw wordLayoutError();
  const headerName = await internalTarget("word/_rels/document.xml.rels",
    section.children('w\\:headerReference[w\\:type="default"]').attr("r:id"),
    "header", /^header\d+\.xml$/);
  const header = await xmlPart("word/" + headerName);
  const anchor = header("wp\\:anchor");
  const extent = anchor.children("wp\\:extent");
  const bounds = section.children("w\\:pgMar");
  const margins = {
    top: Number(bounds.attr("w:top")) / twipsPerPoint,
    right: Number(bounds.attr("w:right")) / twipsPerPoint,
    bottom: Number(bounds.attr("w:bottom")) / twipsPerPoint,
    left: Number(bounds.attr("w:left")) / twipsPerPoint,
  };
  const position = (axis: "H" | "V") => anchor.children("wp\\:position" + axis);
  const anchoredToOrigin = (axis: "H" | "V") =>
    position(axis).attr("relativeFrom") === "page" && position(axis).children("wp\\:posOffset").text() === "0";
  const image = anchor.find("a\\:blip");
  const crop = anchor.find("a\\:srcRect").attr();
  const transform = anchor.find("a\\:xfrm").attr();
  if (anchor.length !== 1 || image.length !== 1 || header("wp\\:inline, w\\:pict, w\\:object, w\\:tbl").length ||
      header("w\\:t").text().trim() || Number(bounds.attr("w:gutter") ?? 0) !== 0 ||
      anchor.attr("behindDoc") !== "1" || !anchoredToOrigin("H") || !anchoredToOrigin("V") ||
      Number(extent.attr("cx")) !== letterheadWidth * emuPerPoint || Number(extent.attr("cy")) !== pageHeight * emuPerPoint ||
      Object.values(crop ?? {}).some(value => Number(value) !== 0) ||
      (transform && ["rot", "flipH", "flipV"].some(attr => ![undefined, "0", "false"].includes(transform[attr])))) {
    throw wordLayoutError();
  }
  const mediaName = await internalTarget("word/_rels/" + headerName + ".rels", image.attr("r:embed"), "image",
    /^media\/[\w.-]+\.(png|jpe?g|webp)$/i);
  const mime = imageMimes[mediaName.split(".").at(-1)!.toLowerCase()];
  return { bytes: await wordPart(archive, "word/" + mediaName, maxImageBytes), mime, format, margins };
}

export async function normalizeLetterhead(
  bytes: Buffer, extension: string, format: LetterheadFormat, margins: LetterheadMargins,
): Promise<LetterheadArtwork> {
  const source = extension === "docx"
    ? await readWordArtwork(bytes)
    : { bytes, mime: imageMimes[extension], format, margins };
  if (source.format !== format) {
    throw new InvalidLetterhead("El Word corresponde a " + source.format + ", pero elegiste " + format + ". Selecciona el formato correcto.");
  }
  if (!matchesPublicMediaSignature(source.bytes.subarray(0, 16), source.mime)) {
    throw new InvalidLetterhead("El diseño debe ser una imagen PNG, JPG o WebP válida.");
  }
  const { height } = letterheadFormats[source.format];
  const { top, right, bottom, left } = source.margins;
  if (!Object.values(source.margins).every(value => Number.isFinite(value) && value >= 0) ||
      letterheadWidth - left - right < 144 || height - top - bottom < 144) {
    throw new InvalidLetterhead("Ajusta los márgenes para dejar al menos 5.08 cm de ancho y de alto para el texto.");
  }
  const image = sharp(source.bytes, { limitInputPixels: 25_000_000, failOn: "warning" });
  const info = await image.metadata().catch(() => null);
  if (!info?.width || !info.height || (info.pages ?? 1) > 1) {
    throw new InvalidLetterhead("Sube una imagen estática que se pueda abrir.");
  }
  const oriented = info.autoOrient ?? info;
  if (Math.abs((oriented.width / oriented.height) / (letterheadWidth / height) - 1) > 0.01) {
    throw new InvalidLetterhead("La imagen no tiene la proporción del tamaño de hoja elegido. Exporta la página completa o cambia el formato.");
  }
  const normalized = await image.rotate().png().toBuffer().catch(() => {
    throw new InvalidLetterhead("No se pudo leer la imagen del diseño.");
  });
  if (normalized.length > maxImageBytes) throw new InvalidLetterhead("El fondo es demasiado pesado. Reduce la resolución de la imagen.");
  return { bytes: normalized, format: source.format, margins: source.margins };
}
