import test from "node:test";
import assert from "node:assert/strict";
import { buildIndustryItems } from "../../client/src/lib/industryCatalog";
import { parsePracticeText } from "../../client/src/lib/practiceText";
import { getPracticeImageDimensions, PRACTICE_IMAGES } from "../../client/src/lib/practiceIndustryImages";
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { firmPartners } from "../../client/src/v3/socios/partners";
import { editableVivasTexto, vivasTexto } from "../../client/src/v3/practicas/vivas";
import { cmsPlainText, serializeCmsText } from "../../shared/cmsText";
import type { IndustryGroup, TeamMember } from "../../shared/schema";

const editorial = [{ id: "acero", nombre: "Acero", linea: "Anterior", lista: ["Lista anterior"], img: "/old.webp", w: 2000, h: 1333, pos: "42% 50%" }];
const industry = (overrides: Partial<IndustryGroup> = {}): IndustryGroup => ({ id: "2", slug: "acero", slugEs: null, name: "Steel", nameEs: "Acero editado", description: "New summary", descriptionEs: "Resumen nuevo", fullDescription: "New details", fullDescriptionEs: "Detalle nuevo", imageUrl: "/new.webp", iconName: null, order: 3, published: true, ...overrides });

test("practice image dimensions match versioned assets and never leak to a different CMS photograph", async () => {
  for (const original of Object.values(PRACTICE_IMAGES)) {
    for (const url of [original, original.replace(/\.webp$/, "-480.webp")]) {
      const metadata = await sharp(fileURLToPath(new URL(`../../client/public${url}`, import.meta.url))).metadata();
      assert.deepEqual(getPracticeImageDimensions(url), { width: metadata.width, height: metadata.height });
      assert.deepEqual(getPracticeImageDimensions(`https://santos-saucedo.replit.app${url}?v=1`), getPracticeImageDimensions(url));
    }
  }
  assert.equal(getPracticeImageDimensions("/media/public/media/new-landscape.webp"), undefined);
  assert.equal(getPracticeImageDimensions("/v3/c-laboral.webp"), undefined);
  assert.equal(getPracticeImageDimensions(null), undefined);
});

test("an empty, loading or entirely hidden catalog never resurrects editorial industries", () => {
  for (const catalog of [undefined, [], [industry({ published: false })]]) assert.deepEqual(buildIndustryItems(catalog, editorial, "es"), []);
});

test("known and added industries share catalog copy, image, order and publication controls", () => {
  const groups = [industry(), industry({ id: "1", slug: "nueva", order: 0 }), industry({ id: "3", slug: "oculta", published: false })];
  const result = buildIndustryItems(groups, editorial, "es");
  assert.deepEqual(result.map(item => item.id), ["nueva", "acero"]);
  assert.equal(result[1].nombre, "Acero editado");
  assert.equal(result[1].linea, "Resumen nuevo");
  assert.deepEqual(result[1].lista, ["Detalle nuevo"]);
  assert.equal(result[1].img, "/new.webp");
  assert.equal(groups[0].order, 3, "reading never mutates the stored records");
});

test("translated copy remains localized while the catalog photograph is shared", () => {
  const result = buildIndustryItems([industry()], [{ ...editorial[0], nombre: "Stahl", linea: "Deutsch", lista: ["Beschreibung"] }], "de");
  assert.equal(result[0].nombre, "Stahl");
  assert.deepEqual(result[0].lista, ["Beschreibung"]);
  assert.equal(result[0].img, "/new.webp");
  assert.equal(buildIndustryItems([industry({ slug: "nueva", imageUrl: null })], editorial, "es")[0].img, "", "new entries never borrow an unrelated industry's photograph");
});

test("confirmed partners follow the editor's order and explicit deactivation", () => {
  const person = (slug: string, order: number, isPublic = true) => ({ slug, name: slug, order, isPublic, published: true, isPartner: true }) as TeamMember;
  const members = [person("mario-saucedo-montemayor", 7), person("enrique-santos-guzman", 1), person("nuevo-socio", 0), person("enrique-santos-arce", 2, false)];
  assert.deepEqual(firmPartners(members).map(item => item.slug), ["nuevo-socio", "enrique-santos-guzman", "mario-saucedo-montemayor"]);
  assert.equal(members[0].slug, "mario-saucedo-montemayor");
});

test("saving formatted practice copy retains tagline, introduction, services and emphasis", () => {
  const rich = serializeCmsText([
    { tag: "h2", attrs: {}, children: ["Lema"] },
    { tag: "p", attrs: {}, children: ["Introducción"] },
    { tag: "h3", attrs: {}, children: ["Servicio"] },
    { tag: "p", attrs: {}, children: [{ tag: "em", attrs: {}, children: ["Detalle con cursiva"] }] },
  ]);
  const parsed = parsePracticeText(rich);
  assert.equal(cmsPlainText(parsed.tagline!), "Lema");
  assert.equal(cmsPlainText(parsed.intro[0]), "Introducción");
  assert.equal(cmsPlainText(parsed.services[0].title), "Servicio");
  assert.match(parsed.services[0].paragraphs[0], /<em>Detalle con cursiva<\/em>/);
  const legacy = parsePracticeText("# Lema\n\nIntroducción\n\n## Servicio\nDetalle con cursiva");
  assert.equal(legacy.tagline, "Lema");
  assert.equal(legacy.services[0].title, "Servicio");
});

test("plate edits retain figure dimensions and formulas while changing allowed copy", () => {
  const before = vivasTexto("es");
  const changed = editableVivasTexto("es", { comun: { tools: "Herramientas editadas" }, placas: { diagnostico: { titulo: "Título nuevo", diagnostico: { preguntas: [] } }, despido: { despido: { moneda: "executable", sueldo: "Sueldo editado" } } } });
  assert.equal(changed.L.diagnostico.titulo, "Título nuevo");
  assert.equal(changed.C.tools, "Herramientas editadas");
  assert.equal(changed.L.diagnostico.diagnostico?.preguntas.length, before.L.diagnostico.diagnostico?.preguntas.length);
  assert.equal(typeof changed.L.despido.despido?.moneda, "function");
  assert.equal(changed.L.despido.despido?.sueldo, "Sueldo editado");
  assert.equal(before.L.diagnostico.titulo, vivasTexto("es").L.diagnostico.titulo);
});
