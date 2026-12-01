import test from "node:test";
import assert from "node:assert/strict";
import { cmsPlainText, parseCmsText, serializeCmsText } from "../../shared/cmsText";
import { getCmsTextPresentation, textWithNativeFormatting } from "../../shared/cmsTextPresentation";

test("existing priority emphasis loads as italic in every language", () => {
  for (const language of ["es", "en", "de", "zh", "ko", "ja", "ar", "ru", "fr", "it"]) {
    const presentation = getCmsTextPresentation("about", [language, "priority", 0, "em"]);
    assert.equal(presentation.italic, true);
    assert.equal(presentation.font, "serif");
    assert.equal(presentation.weight, 300);
    const formatted = textWithNativeFormatting("Prevenir", presentation);
    assert.match(formatted, /<em>Prevenir<\/em>/);
    assert.equal(cmsPlainText(formatted), "Prevenir");
    assert.equal(getCmsTextPresentation("about", [language, "priority", 0, "antes"]).italic, false);
  }
});

test("an explicit normal value never regains the legacy italic default", () => {
  const presentation = getCmsTextPresentation("about", ["priority", 0, "em"]);
  const normal = serializeCmsText([{ tag: "span", attrs: {}, children: ["Prevenir"] }]);
  assert.equal(textWithNativeFormatting(normal, presentation), normal);
  assert.doesNotMatch(textWithNativeFormatting(normal, presentation), /<em>/);
});

test("active design distinguishes headings, philosophy, captions and shared navigation", () => {
  assert.equal(getCmsTextPresentation("about", ["subtitle"]).font, "serif");
  assert.equal(getCmsTextPresentation("about", ["values", 0, "title"]).weight, 400);
  assert.equal(getCmsTextPresentation("home", ["creemos", "quote"]).italic, undefined);
  assert.equal(getCmsTextPresentation("about", ["boardCaption"]).uppercase, true);
  assert.equal(getCmsTextPresentation("navigation", ["items", 0, "labels", "es"]).uppercase, true);
  assert.equal(getCmsTextPresentation("navigation", ["footerItems", 0, "labels", "es"]).uppercase, undefined);
});

test("existing legal labels and bullet lists load with their public structure", () => {
  const value = "Datos de identificación:\nNombre y correo\n• Teléfono\n• Domicilio\n\nContacto";
  const formatted = textWithNativeFormatting(value, getCmsTextPresentation("privacy", ["sections", 0, "content"]));
  assert.match(formatted, /<strong>Datos de identificación:<\/strong>/);
  assert.match(formatted, /<ul><li>/);
  assert.doesNotMatch(formatted, /• /);
  assert.equal(parseCmsText(formatted)?.length, 4);
  assert.equal(textWithNativeFormatting(formatted, { font: "sans", weight: 400, legal: true }), formatted);
});
