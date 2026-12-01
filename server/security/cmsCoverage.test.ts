import test from "node:test";
import assert from "node:assert/strict";
import { cmsDefaults, validateCmsValue } from "../../shared/cms";
import { cmsEditorPages, getCmsEditorPage } from "../../client/src/features/site-config/editorMetadata";
import { normalizeHomeOrder } from "../../client/src/lib/homeOrder";

const languages = ["es", "en", "de", "zh", "ko", "ja", "ar", "ru", "fr", "it"];

test("every scoped page field exists in the source loaded and saved by its editor", () => {
  for (const page of cmsEditorPages) for (const tab of page.tabs) {
    const section = cmsDefaults[tab.section] as Record<string, unknown>;
    assert(section, `${page.id}/${tab.section}`);
    const locales = languages.filter(language => language in section);
    for (const content of locales.length ? locales.map(language => section[language]) : [section]) {
      for (const path of tab.fields ?? []) {
        const field = path.split(".").reduce<any>((value, key) => value?.[key], content);
        assert.notEqual(field, undefined, `${page.id}/${tab.section}/${path}`);
      }
    }
  }
  const practices = cmsEditorPages.find(page => page.id === "practices")!;
  assert(practices.tabs.some(tab => tab.section === "about" && tab.fields?.includes("response")), "The reaction plate must save the source consumed publicly");
});

test("new visible copy and active practice plates have editable sources in all ten locales", () => {
  for (const language of languages) {
    const data = cmsDefaults as any;
    assert.equal(data.home[language].intro.entitiesValue, "32");
    assert(data.about[language].forwardImage && data.about[language].forwardImageAlt);
    assert(data.chrome[language].header.skipToMain && data.chrome[language].header.skipToNav);
    assert(data.chrome[language].search.emptyTemplate);
    for (const id of ["diagnostico", "despido", "compra", "estancias"]) assert(data.v3[language].laminasVivas.placas[id].titulo);
  }
});

test("shared configuration never impersonates the last page that uses it", () => {
  assert.equal(getCmsEditorPage("chrome").id, "configuracion");
  assert.equal(getCmsEditorPage("contactData").id, "configuracion");
  assert.equal(getCmsEditorPage("navigation").id, "configuracion");
  assert.equal(getCmsEditorPage("media").id, "media");
});

test("legacy home order remains valid and Industries can move independently", () => {
  const layout = structuredClone(cmsDefaults.layout) as any;
  const old = ["monitor", "firma", "practicas", "creemos", "extranjeras", "socios"];
  layout.homeOrder = old;
  assert.deepEqual(validateCmsValue("layout", layout), []);
  assert.deepEqual(normalizeHomeOrder(old), ["monitor", "firma", "practicas", "industrias", "creemos", "extranjeras", "socios"]);
  layout.homeOrder = ["industrias", ...old];
  assert.deepEqual(validateCmsValue("layout", layout), []);
  assert.deepEqual(normalizeHomeOrder(layout.homeOrder), layout.homeOrder);
  layout.homeOrder = ["industrias", "industrias", ...old];
  assert(validateCmsValue("layout", layout).length);
});

test("contact mosaic can reorder and hide photos while rejecting invalid references", () => {
  const media = structuredClone(cmsDefaults.media) as any;
  media.contactGallery.reverse();
  media.contactGallery[0].enabled = false;
  assert.deepEqual(validateCmsValue("media", media), []);
  media.contactGallery[0].photo = "missing-photo";
  assert(validateCmsValue("media", media).some(error => error.includes("photo")));
  media.contactGallery[0].photo = "fachada";
  media.contactGallery[0].slot = media.contactGallery[1].slot;
  assert(validateCmsValue("media", media).some(error => error.includes("contactGallery")));
});

test("practice plate copy cannot change the geometry's array structure", () => {
  const data = structuredClone(cmsDefaults.v3) as any;
  data.es.laminasVivas.placas.diagnostico.titulo = "Título editable";
  assert.deepEqual(validateCmsValue("v3", data), []);
  data.es.laminasVivas.placas.diagnostico.pie.push("Unexpected stage");
  assert(validateCmsValue("v3", data).some(error => error.includes("pie")));
});

test("media metadata stays plain and image references reject executable URLs", () => {
  const data = structuredClone(cmsDefaults.v3) as any;
  data.es.media.practiceDetails["migratorio"].alt = "Descripción editable";
  data.es.media.practiceDetails["migratorio"].pos = "50% 30%";
  assert.deepEqual(validateCmsValue("v3", data), []);
  data.es.media.about.hero = "javascript:alert(1)";
  assert(validateCmsValue("v3", data).some(error => error.includes("media.about.hero")));
});
