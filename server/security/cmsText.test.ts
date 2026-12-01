import test from "node:test";
import assert from "node:assert/strict";
import { cmsPlainText, isCmsFormattingField, isCmsRichText, isSafeCmsTextLink, parseCmsText, serializeCmsText, type CmsTextNode } from "../../shared/cmsText";
import { cmsDefaults, validateCmsValue } from "../../shared/cms";

const wrapped = (html: string) => `<span data-ss-text="1">${html}</span>`;
const paragraph = (children: CmsTextNode["children"]): CmsTextNode => ({ tag: "p", attrs: {}, children });

test("CMS formatting round trips combined marks, font, size, alignment and escaped text", () => {
  const nodes: CmsTextNode[] = [{ tag: "p", attrs: { "data-ss-align": "center" }, children: [
    { tag: "span", attrs: { "data-ss-font": "serif", "data-ss-size": "large" }, children: [
      { tag: "strong", attrs: {}, children: [{ tag: "em", attrs: {}, children: ["Firma & <equipo> \"áé\" 🚀"] }] },
    ] }, { tag: "br", attrs: {}, children: [] }, { tag: "u", attrs: {}, children: ["Segunda línea"] },
  ] }];
  const value = serializeCmsText(nodes);
  assert.equal(isCmsRichText(value), true);
  assert.deepEqual(parseCmsText(value), nodes);
  assert.equal(cmsPlainText(value), 'Firma & <equipo> "áé" 🚀\nSegunda línea');
  assert.equal(cmsPlainText(wrapped("<p>Uno</p><p>Dos</p>")), "Uno\nDos");
  assert.equal(cmsPlainText(wrapped("<p>&nbsp;&#225;&#x1f680;</p>")), "\u00a0á🚀");
});

test("ordinary text and HTML remain plain and legacy Markdown extracts conservatively", () => {
  assert.equal(parseCmsText("**Firma** _equipo_"), null);
  assert.equal(parseCmsText("<p>Texto sin marcador</p>"), null);
  assert.equal(parseCmsText('<span title=" data-ss-text=1">Texto sin marcador</span>'), null);
  assert.equal(cmsPlainText("<b>No interpretar</b>"), "<b>No interpretar</b>");
  const invalidLegacy = wrapped('<p onclick="x">Contenido anterior</p>');
  assert.equal(cmsPlainText(invalidLegacy), invalidLegacy);
  assert.equal(cmsPlainText("**Firma** _equipo_ [Contacto](/es/contacto)"), "Firma equipo Contacto");
  assert.equal(cmsPlainText("nombre_con_guiones"), "nombre_con_guiones");
});

test("CMS parser rejects arbitrary markup, unknown attributes and malformed structures", () => {
  for (const html of [
    '<script>alert(1)</script>', '<img src="/media/a.png">', '<span style="color:red">Texto</span>',
    '<strong onclick="x">Texto</strong>', '<span class="x">Texto</span>', '<span data-ss-font="Arial">Texto</span>',
    '<span data-ss-size="100px">Texto</span>', '<p data-ss-align="diagonal">Texto</p>', '<p><em>sin cierre</p>',
    '<strong><p>bloque inválido</p></strong>', '<li>huérfano</li>', '<ul><p>lista inválida</p></ul>',
    '<p data-ss-align="left" data-ss-align="right">Duplicado</p>', '<p>&unknown;</p>', '<p>&#0;</p>',
    '<p>&#xD800;</p>', '<p>&#x110000;</p>', '<p>&#x7f;</p>', '<p>&</p>', '<a>Sin enlace</a>',
    '<a href="/uno"><a href="/dos">Anidado</a></a>', '<p/>', '<!-- comentario -->',
  ]) assert.throws(() => parseCmsText(wrapped(html)), html);
  for (const value of ['<span data-ss-text="2"><p>x</p></span>', '<span data-ss-text="1" class="x"><p>x</p></span>', '<span data-ss-text="1"><p>x</p>', '<span data-ss-text=1><p>x</p></span>']) assert.throws(() => parseCmsText(value));
});

test("CMS links preserve approved schemes and reject executable or ambiguous addresses", () => {
  for (const href of ["https://santossaucedo.com/es/", "http://example.com", "/es/contacto?x=1&y=2", "https://example.test/documento%20legal", "mailto:info@santossaucedo.com", "tel:+528183352086"]) {
    assert.equal(isSafeCmsTextLink(href), true, href);
    const nodes = [paragraph([{ tag: "a", attrs: { href }, children: ["Contacto"] }])];
    assert.deepEqual(parseCmsText(serializeCmsText(nodes)), nodes);
  }
  for (const href of ["javascript:alert(1)", "data:text/html,a", "//example.com", "/\\example.com", "https://example.com/\n", "https://user:secret@example.com", "/%2fexample.com", "/%5cexample.com", "https://example.com/%0a", "ftp://example.com", "mailto:", "tel:"]) {
    assert.equal(isSafeCmsTextLink(href), false, href);
    assert.throws(() => serializeCmsText([paragraph([{ tag: "a", attrs: { href }, children: ["X"] }])]), href);
  }
});

test("CMS formatting enforces length, depth, node and ordered-list limits", () => {
  assert.throws(() => parseCmsText(wrapped(`<p>${"a".repeat(60_000)}</p>`)));
  assert.throws(() => serializeCmsText([paragraph(["a".repeat(60_000)])]));
  assert.throws(() => parseCmsText(wrapped("<span>".repeat(15) + "x" + "</span>".repeat(15))));
  assert.throws(() => parseCmsText(wrapped("<br>".repeat(12_001))));
  assert.deepEqual(parseCmsText(wrapped('<ol start="1000"><li><p>Último</p></li></ol>'))?.[0].attrs, { start: "1000" });
  assert.throws(() => parseCmsText(wrapped('<ol start="1001"><li>Fuera de rango</li></ol>')));
});

test("CMS formatting only applies to displayed text fields", () => {
  for (const [section, path] of [
    ["home", ["es", "firma", "title"]], ["about", ["en", "historyText1"]],
    ["home", ["es", "firma", "body", "0"]], ["contact", ["es", "successMessage"]],
  ] as const) assert.equal(isCmsFormattingField(section, [...path]), true);
  for (const [section, path] of [
    ["seo", ["home", "es", "title"]], ["contactData", ["phone"]], ["links", ["about"]],
    ["home", ["es", "hero", "words", "0"]], ["home", ["es", "hero", "practiceWords", "0"]], ["home", ["es", "hero", "tagline"]],
    ["about", ["es", "heroImageAlt"]], ["home", ["es", "firma", "alt"]], ["about", ["en", "nextLabelAria"]],
    ["careers", ["applyEmail"]], ["home", ["figures", "0", "value"]], ["offices", ["map", "latitude"]],
    ["navigation", ["items", "0", "href"]], ["media", ["photos", "0", "url"]],
  ] as const) assert.equal(isCmsFormattingField(section, [...path]), false, `${section}.${path.join(".")}`);
});

test("CMS validation accepts approved formatted content and rejects formatting in technical fields", () => {
  const home: any = structuredClone(cmsDefaults.home);
  home.es.firma.title = wrapped('<p><strong>La firma</strong></p>');
  assert.deepEqual(validateCmsValue("home", home), []);
  home.es.firma.alt = home.es.firma.title;
  assert.ok(validateCmsValue("home", home).some(error => error.includes("sin formato")));
  home.es.firma.alt = "La fachada";
  home.es.firma.title = wrapped('<p onclick="alert(1)">No permitido</p>');
  assert.ok(validateCmsValue("home", home).some(error => error.includes("formato de texto")));
  const seo: any = structuredClone(cmsDefaults.seo);
  seo.home.title.es = wrapped("<p>Título</p>");
  assert.ok(validateCmsValue("seo", seo).length > 0);
});

test("CMS translation protects complete formatting tags, links and contact tokens in order", async () => {
  const { protectSensitiveTokens } = await import("../cms/cmsTranslationAgent");
  const original = 'info@example.test <span data-ss-text="1"><p><a href="https://example.test/?x=1&amp;y=2">Hola</a> +52 81 5555 0000 [[KEEP_0]]</p></span>';
  const protectedText = protectSensitiveTokens(original);
  assert.equal(protectedText.safe.includes("data-ss-text"), false);
  assert.equal(protectedText.safe.includes("example.test"), false);
  assert.equal(protectedText.restore(protectedText.safe.replace("Hola", "Hello")), original.replace("Hola", "Hello"));
  assert.throws(() => protectedText.restore(protectedText.safe.replace("[[KEEP_0]]", "")));
  assert.throws(() => protectedText.restore(protectedText.safe + "[[KEEP_0]]"));
  assert.throws(() => protectedText.restore(protectedText.safe.replace("[[KEEP_0]]", "[[KEEP_1]]")));
});
