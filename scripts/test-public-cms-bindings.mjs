// Isolated frontend regression: every API response is synthetic; no CMS or public
// form is written. Run against Vite with CMS_PUBLIC_QA_URL=http://127.0.0.1:5184.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = process.env.CMS_PUBLIC_QA_URL || "http://127.0.0.1:5184";
if (!new Set(["127.0.0.1", "localhost"]).has(new URL(base).hostname)) throw new Error("These synthetic fixtures must run on localhost.");
const defaults = JSON.parse(fs.readFileSync(path.join(root, "shared/cms-defaults.json"), "utf8"));
const rich = text => `<span data-ss-text="1"><em>${text}</em></span>`;
const note = { id: "qa-note", slug: "qa-note", title: rich("QA English title"), titleEs: rich("QA título español"), excerpt: rich("QA English excerpt"), excerptEs: rich("QA extracto español"), content: rich("QA English body"), contentEs: rich("QA cuerpo español"), published: true, date: "2026-11-30T12:00:00Z", category: "insights", documentUrl: "/qa-document.pdf", sourceUrl: "https://www.dof.gob.mx/", sourceName: "DOF" };
const job = { id: "qa-job", title: rich("QA English job"), titleEs: rich("QA vacante española"), description: rich("QA job description"), descriptionEs: rich("QA descripción vacante"), published: true, type: "full_time", location: "QA location", department: "QA department" };
const token = "a".repeat(44);
const brave = "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser";
const executablePath = process.env.CMS_QA_BROWSER || (fs.existsSync(brave) ? brave : undefined);
const browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
let cases = 0;
let activeCase;

async function saveFailure(error) {
  if (!activeCase || activeCase.page.isClosed()) return;
  const { page, route, language, errors } = activeCase;
  const folder = process.env.CMS_QA_ARTIFACT_DIR || path.join(os.tmpdir(), "santos-public-cms-failures");
  fs.mkdirSync(folder, { recursive: true });
  const stem = path.join(folder, `${cases + 1}-${language}-${route.split("?")[0].replace(/[^a-z0-9]+/gi, "-")}`);
  const url = new URL(page.url());
  url.search = "";
  await page.screenshot({ path: `${stem}.png`, fullPage: false }).catch(() => {});
  fs.writeFileSync(`${stem}.html`, await page.content());
  fs.writeFileSync(`${stem}.json`, JSON.stringify({ url: url.href, title: await page.title(), error: error.message, pageErrors: errors }, null, 2));
  console.error(`QA failure screenshot, DOM and metadata: ${stem}.{png,html,json}`);
}

async function visit(route, language = "es", change = () => {}, viewport = { width: 1280, height: 900 }, apiErrors = []) {
  const cms = structuredClone(defaults);
  change(cms);
  const context = await browser.newContext({ viewport, reducedMotion: "reduce", locale: language });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const errors = [];
  activeCase = { page, route, language, errors };
  page.on("pageerror", error => errors.push(error.message));
  await page.route("**/*", async request => {
    const url = new URL(request.request().url());
    if (!["127.0.0.1", "localhost"].includes(url.hostname)) return request.abort();
    if (!url.pathname.startsWith("/api/")) return request.continue();
    const endpoint = url.pathname;
    let value = [];
    if (apiErrors.includes(endpoint)) return request.fulfill({ status: 500, contentType: "application/json", body: '{"error":"QA fixture error"}' });
    if (endpoint === "/api/site-config") value = cms;
    else if (endpoint === "/api/site-content") value = { phone: "+52 81 0000 0000", email: "qa@example.test", recruitmentEmail: "recruitment@example.test", address: "QA Street, QA District, QA City, QA State, México", directionsUrl: "https://www.google.com/maps" };
    else if (endpoint === "/api/active-languages") value = { activeLanguages: ["es", "en", "ar", "fr", "de", "zh", "ko", "ja", "ru", "it"] };
    else if (endpoint === "/api/detect-language") value = { language };
    else if (endpoint === "/api/news") value = [note, { ...note, id: "qa-other", slug: "qa-other" }];
    else if (endpoint === "/api/news/qa-note") value = note;
    else if (endpoint === "/api/news/qa-note/authors") value = [{ id: "qa-author", slug: "qa-author", name: "QA Author", title: "QA Partner", titleEs: "QA Socio", bio: "QA Biography", bioEs: "QA Biografía", published: true, isPublic: true }];
    else if (endpoint === "/api/jobs") value = [job];
    else if (endpoint === "/api/testimonials") value = [{ id: "qa-testimonial", authorName: "QA Person", quote: rich("QA testimonial"), rating: 5 }];
    else if (endpoint === "/api/testimonials/invite") value = { valid: true };
    else if (endpoint.includes("translation") || endpoint.includes("localized-content")) value = {};
    return request.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(value) });
  });
  await Promise.all([page.waitForResponse(response => new URL(response.url()).pathname === "/api/site-config"), page.goto(`${base}/${language}${route}`, { waitUntil: "domcontentloaded", timeout: 60000 })]);
  return { page, cms, errors, close: async () => { assert.deepEqual(errors, [], `${language}${route} page errors`); await context.close(); activeCase = undefined; cases++; console.log(`PASS ${cases}: ${language}${route}`); } };
}

try {
  if (process.env.CMS_QA_CASE === "interns") {
    const test = await visit("/careers/interns", "es", cms => { cms.interns.es.heroTitle = rich("QA interns"); });
    await test.page.getByTestId("text-interns-title").locator("em").waitFor();
    await test.page.getByTestId("career-application-form").waitFor();
    await test.close();
  } else {
  if (!process.env.CMS_QA_SKIP_BASE) for (const language of ["es", "en"]) {
    let test = await visit("/news", language);
    await test.page.locator('[data-testid^="text-news-title-qa-note"] em').waitFor();
    await test.page.locator('[data-testid^="text-news-excerpt-qa-note"] em').waitFor();
    assert.equal((await test.page.locator('[data-testid="page-news"]').innerText()).includes("data-ss-text"), false);
    await test.close();

    test = await visit("/news/qa-note", language, cms => { cms["news-detail"][language].documentLabel = "QA document label"; });
    await test.page.getByTestId("text-news-title").locator("em").waitFor();
    await test.page.getByTestId("container-news-content").locator("em").waitFor();
    await test.page.getByRole("link", { name: "QA document label", exact: true }).waitFor();
    await test.close();

    test = await visit("/careers", language, cms => { cms.careers[language].heroTitle = rich("QA careers"); });
    await test.page.getByTestId("text-careers-title").locator("em").waitFor();
    await test.page.getByTestId("card-position-0").locator("h3 em").waitFor();
    await test.close();

    test = await visit("/careers/interns", language, cms => { cms.interns[language].heroTitle = rich("QA interns"); });
    await test.page.getByTestId("text-interns-title").locator("em").waitFor();
    await test.page.getByTestId("career-application-form").waitFor();
    await test.close();

    test = await visit("/contact", language, cms => { cms.contact[language].title = rich("QA contact"); cms.v3[language].contacto.formH = rich("QA form heading"); });
    await test.page.getByTestId("text-contact-title").locator("em").waitFor();
    await test.page.getByTestId("form-contact").locator("h3 em").waitFor();
    await test.close();

    test = await visit("/offices", language, cms => { cms.offices[language].intro = rich("QA office introduction"); cms.offices[language].hoursDetails = "QA hours"; });
    await test.page.getByTestId("text-offices-intro").locator("em").waitFor();
    assert.equal(await test.page.getByTestId("text-office-hours").innerText(), "QA hours");
    await test.close();

    test = await visit("/newsletter", language, cms => { cms.newsletter[language].title = rich("QA newsletter"); });
    await test.page.getByTestId("text-newsletter-title").locator("em").waitFor();
    await test.page.getByTestId("form-newsletter").waitFor();
    await test.close();

    for (const [route, section, hero] of [["/privacy-policy", "privacy", "text-privacy-subtitle"], ["/terms", "terms", "text-terms-subtitle"]]) {
      test = await visit(route, language, cms => { cms[section][language].subtitle = rich(`QA ${section}`); });
      await test.page.getByTestId(hero).locator("em").waitFor();
      await test.close();
    }

    test = await visit("/testimonios", language, cms => { cms.testimonials[language].title = rich("QA testimonials"); });
    await test.page.getByTestId("text-testimonials-title").locator("em").waitFor();
    await test.page.getByTestId("testimonial-qa-testimonial").locator("blockquote em").waitFor();
    await test.close();

    test = await visit(`/testimonios/escribir?t=${token}`, language, cms => { cms.testimonials.form[language].title = rich("QA invitation"); });
    await test.page.getByTestId("text-testimonial-write-title").locator("em").waitFor();
    await test.page.getByTestId("form-testimonial").waitFor();
    await test.close();

    test = await visit("/newsletter/unsubscribe?token=synthetic", language, cms => { cms.forms.unsubscribe[language].title = rich("QA unsubscribe"); });
    await test.page.locator("h1 em").waitFor();
    assert.match(await test.page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
    await test.close();

    test = await visit("/qa-missing", language, cms => { cms["not-found"][language].title = rich("QA missing"); });
    await test.page.getByTestId("text-404-title").locator("em").waitFor();
    await test.close();
  }

  if (!process.env.CMS_QA_SKIP_BLOCKS) for (const [route, section, blocks] of [
    ["/careers/interns", "interns", { hero: "section-interns-hero", formulario: "section-cta" }],
    ["/newsletter", "newsletter", { hero: "section-newsletter-hero", formulario: "section-newsletter-form", relacionadas: "section-newsletter-news" }],
    ["/privacy-policy", "privacy", { hero: "section-privacy-hero", legal: "section-privacy-body", contacto: "section-privacy-contact-band" }],
    ["/terms", "terms", { hero: "section-terms-hero", legal: "section-terms-body", contacto: "section-terms-contact-band" }],
    ["/contact", "contact", { oficinas: "contact-photo-fachada", mapa: "panel-contact-map" }],
    ["/news/qa-note", "news", { notaEncabezado: "section-news-hero", notaContenido: "container-news-content", notaDocumento: "link-news-document", notaCompartir: "section-share", notaAutores: "section-related-authors", notaRelacionadas: "section-related-news", suscripcion: "section-article-subscribe" }],
  ]) {
    for (const [block, id] of Object.entries(blocks)) {
      const test = await visit(route, "es", cms => { cms.layout.pages[section].blocks[block] = false; });
      await test.page.locator("main").waitFor();
      await test.page.getByTestId(id).waitFor({ state: "detached" });
      assert.equal(await test.page.getByTestId(id).count(), 0, `${section}.${block} must be hidden`);
      test.cms.layout.pages[section].blocks[block] = true;
      await test.page.reload({ waitUntil: "domcontentloaded" });
      await test.page.getByTestId(id).waitFor();
      await test.close();
    }
  }

  let test = await visit("/offices", "es", cms => { cms.layout.pages.offices.blocks.horario = false; });
  await test.page.getByTestId("link-phone").waitFor();
  await test.page.getByTestId("text-office-hours").waitFor({ state: "detached" });
  assert.equal(await test.page.getByTestId("text-office-hours").count(), 0);
  await test.close();

  test = await visit("/qa-missing", "es", cms => { cms.layout.pages["not-found"].blocks.contenido = false; });
  await test.page.locator("main").waitFor();
  await test.page.getByTestId("section-not-found-hero").waitFor({ state: "detached" });
  await test.close();

  test = await visit(`/testimonios/escribir?t=${token}`, "es", cms => { cms.layout.pages.testimonials.enabled = false; });
  await test.page.getByTestId("page-hidden").first().waitFor({ state: "attached" });
  assert.equal(await test.page.getByTestId("form-testimonial").count(), 0);
  await test.close();

  test = await visit("/contact", "es", cms => { cms.contact.es.validation.fullNameRequired = "QA name required"; });
  await test.page.getByTestId("button-contact-next").click();
  await test.page.getByText("QA name required", { exact: true }).waitFor();
  await test.close();

  test = await visit("/contact", "es", cms => { cms.layout.pages.contact.blocks.datos = false; });
  await test.page.getByTestId("text-contact-title").waitFor();
  await test.page.getByTestId("text-office-address").waitFor({ state: "detached" });
  assert.equal(await test.page.getByTestId("text-office-address").count(), 0);
  await test.close();

  test = await visit("/contact", "es", cms => { cms.media.contactGallery[0].photo = "escultura"; cms.media.contactGallery[1].enabled = false; });
  await test.page.locator(".sh-ofi__f--fachada img").waitFor();
  assert.equal(await test.page.locator(".sh-ofi__f--fachada img").getAttribute("src"), test.cms.media.photos.escultura.url);
  assert.equal(await test.page.locator(".sh-ofi__f--vestibulo img").count(), 0);
  await test.close();

  test = await visit("/offices", "es", cms => { const facade = cms.media.officeGallery.find(item => item.photo === "fachada"); if (facade) facade.enabled = false; else cms.media.officeGallery.push({ photo: "fachada", enabled: false, featured: true, alt: "QA facade", altEs: "QA fachada" }); });
  await test.page.getByTestId("section-gallery").waitFor();
  assert.equal(await test.page.getByTestId("section-gallery").locator('img[src*="fachada"]').count(), 0);
  await test.close();

  test = await visit("/careers", "es", cms => { cms.careers.es.positionsError = "QA vacancy error"; }, undefined, ["/api/jobs"]);
  await test.page.getByText("QA vacancy error", { exact: true }).waitFor();
  await test.close();

  test = await visit("/newsletter", "ar", () => {}, { width: 390, height: 844 });
  await test.page.getByTestId("form-newsletter").waitFor();
  assert.equal(await test.page.locator("html").getAttribute("dir"), "rtl");
  assert.equal(await test.page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false);
  await test.close();

  test = await visit("/newsletter", "es", cms => { cms.layout.pages.news.enabled = false; });
  await test.page.getByTestId("form-newsletter").waitFor();
  await test.page.getByTestId("section-newsletter-news").waitFor({ state: "detached" });
  await test.close();

  test = await visit("/news", "es", cms => { cms.layout.pages.newsletter.enabled = false; });
  await test.page.getByTestId("card-news-qa-note").waitFor();
  await test.page.getByTestId("section-news-subscribe").waitFor({ state: "detached" });
  await test.close();

  test = await visit("/careers", "es", cms => { cms.layout.pages.interns.enabled = false; });
  await test.page.getByTestId("card-position-0").waitFor();
  await test.page.getByTestId("section-internship").waitFor({ state: "detached" });
  await test.close();

  test = await visit("/contact", "es", cms => { cms.layout.pages.offices.enabled = false; });
  await test.page.getByTestId("form-contact").waitFor();
  await test.page.getByTestId("link-contact-offices").waitFor({ state: "detached" });
  await test.close();

  test = await visit("/contact", "es", cms => { [cms.media.contactGallery[0], cms.media.contactGallery[1]] = [cms.media.contactGallery[1], cms.media.contactGallery[0]]; });
  await test.page.locator(".sh-ofi__f--fachada img").waitFor();
  assert.equal(await test.page.locator(".sh-ofi__f--fachada img").getAttribute("src"), test.cms.media.photos[test.cms.media.contactGallery[0].photo].url);
  await test.close();
  console.log(`PASS ${cases} isolated public CMS cases (ES, EN, RTL; content, media, block visibility, errors, noindex).`);
  }
} catch (error) {
  await saveFailure(error);
  throw error;
} finally {
  await browser.close();
}
