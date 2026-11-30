// Oficio follows the original Word files: 8.5 × 13 inches.
export const letterheadFormats = {
  carta: { label: "Carta", height: 792 },
  oficio: { label: "Oficio", height: 936 },
} as const;
export const letterheadWidth = 612;
export type LetterheadFormat = keyof typeof letterheadFormats;
export type LetterheadTemplateId = string;
export type LetterheadMargins = { top: number; right: number; bottom: number; left: number };
export const defaultLetterheadMargins: LetterheadMargins = { top: 132, right: 62, bottom: 76, left: 62 };

export type LetterheadTemplate = {
  id: string;
  label: string;
  description?: string;
  format: LetterheadFormat;
  previewUrl: string;
};

type BuiltInLetterhead = LetterheadTemplate & { margins: LetterheadMargins };

const newDesigns = [
  ["clasica", "Clásica", 147.8, 76.75, 61.2],
  ["institucional", "Institucional", 129, 74.4, 61.2],
  ["patron", "Patrón", 147.8, 76.75, 61.2],
  ["clasica-pie", "Clásica con pie institucional", 133.4, 77.4, 61.2],
  ["banda-lateral", "Banda lateral", 144, 104.4, 61.2],
  ["cuadro-seccion", "Cuadro de sección", 144, 187.2, 61.2],
  ["columna-azul", "Columna azul", 144, 57.6, 187.2],
] as const;

export const letterheadTemplates: BuiltInLetterhead[] = newDesigns.flatMap(([design, label, top, bottom, right]) =>
  (["carta", "oficio"] as const).map((format) => ({
    id: `${design}-${format}`,
    label,
    format,
    previewUrl: `/letterheads/${design}-${format}.png`,
    margins: { top, right, bottom, left: 61.2 },
  })),
);

// These IDs remain readable so documents created before the new catalog keep working.
const legacyTemplates: BuiltInLetterhead[] = [
  ["clasica", "Clásica anterior"],
  ["banda-azul", "Bandas azules anterior"],
  ["trama", "Trama institucional anterior"],
  ["pie-azul", "Pie azul anterior"],
].map(([id, label]) => ({ id, label, format: "carta", previewUrl: `/letterheads/${id}.png`, margins: defaultLetterheadMargins }));

export const DEFAULT_LETTERHEAD_TEMPLATE = "clasica-carta";
export const MAX_LETTERHEAD_MB = 12;
export const LETTERHEAD_TEMPLATE_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,63}$/;

export function getBuiltInLetterheadTemplate(id: string) {
  return letterheadTemplates.find(template => template.id === id) ?? legacyTemplates.find(template => template.id === id);
}
