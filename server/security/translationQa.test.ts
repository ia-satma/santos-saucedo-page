import test from "node:test";
import assert from "node:assert/strict";
import { reviewTranslation } from "../services/translationQa";

test("translation QA passes matching content with preserved URL and placeholders", () => {
  const result = reviewTranslation(
    { title: "Employment obligations", url: "https://example.com/a", token: "[[KEEP_0]]" } as any,
    { title: "Les obligations d'emploi", url: "https://example.com/a", token: "[[KEEP_0]]" } as any,
    "fr",
  );
  assert.equal(result.status, "passed");
});

test("translation QA blocks missing fields and broken URLs", () => {
  const result = reviewTranslation(
    { title: "Employment obligations", url: "https://example.com/a" } as any,
    { title: "", url: "https://other.example/a" } as any,
    "en",
  );
  assert.equal(result.status, "blocked");
  assert.ok(result.findings.some((finding) => finding.code === "missing_field"));
  assert.ok(result.findings.some((finding) => finding.code === "url_mismatch"));
});

test("translation QA blocks a target language without expected markers", () => {
  const result = reviewTranslation(
    { title: "Obligaciones laborales" } as any,
    { title: "Obligaciones laborales" } as any,
    "de",
  );
  assert.equal(result.status, "blocked");
  assert.ok(result.findings.some((finding) => finding.code === "language_marker_missing"));
});

test("translation QA blocks changed contact, date and HTML tokens", () => {
  const result = reviewTranslation(
    { body: "Contacta ia@satma.mx el 18/11/2026 <strong>hoy</strong>" } as any,
    { body: "Contacta otra@example.com el 19/11/2026 <em>hoy</em>" } as any,
    "fr",
  );
  assert.equal(result.status, "blocked");
  assert.ok(result.findings.some((finding) => finding.code === "email_mismatch"));
  assert.ok(result.findings.some((finding) => finding.code === "date_mismatch"));
  assert.ok(result.findings.some((finding) => finding.code === "html_mismatch"));
});

test("translation QA preserves CMS formatting and checks text without markup", () => {
  const format = (text: string) => `<span data-ss-text="1"><p><span data-ss-font="serif" data-ss-size="large"><em>${text}</em></span></p></span>`;
  assert.equal(reviewTranslation({ title: format("Hola") }, { title: format("Hello") }, "en").status, "passed");
  const changed = reviewTranslation({ title: format("Hola") }, { title: format("Hello").replace('data-ss-font="serif"', 'data-ss-font="sans"') }, "en");
  assert.equal(changed.status, "blocked");
  assert.ok(changed.findings.some(finding => finding.code === "format_mismatch"));
  const unsafe = reviewTranslation({ title: format("Hola") }, { title: '<span data-ss-text="1"><script>x</script></span>' }, "en");
  assert.ok(unsafe.findings.some(finding => finding.code === "format_invalid"));
});
