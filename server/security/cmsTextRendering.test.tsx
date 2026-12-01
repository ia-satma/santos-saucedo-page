import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CmsText, cmsTextWords } from "../../client/src/components/editorial/CmsText";
import { serializeCmsText } from "../../shared/cmsText";

const value = serializeCmsText([{ tag: "p", attrs: {}, children: [
  { tag: "strong", attrs: {}, children: [{ tag: "span", attrs: { "data-ss-font": "sans", "data-ss-size": "large" }, children: ["Nuestra firma"] }] },
  " ", { tag: "em", attrs: {}, children: ["continúa"] },
] }]);

test("CMS formatting keeps the public heading semantic and fonts responsive", () => {
  const html = renderToStaticMarkup(<h2><CmsText text={value} /></h2>);
  assert.match(html, /<strong>/);
  assert.match(html, /<em[^>]*>continúa<\/em>/);
  assert.match(html, /font-family:var\(--font-sans\)/);
  assert.match(html, /font-size:1.125em/);
  assert.doesNotMatch(html, /<p>|data-ss-text|&lt;span/);
});

test("formatted words preserve emphasis during word-by-word animations", () => {
  const words = cmsTextWords(value);
  assert.equal(words.length, 3);
  assert.match(renderToStaticMarkup(<>{words[0]}</>), /<strong>/);
  assert.match(renderToStaticMarkup(<>{words[2]}</>), /<em[^>]*>continúa/);
});

test("formatted button text never creates a nested link", () => {
  const text = serializeCmsText([{ tag: "a", attrs: { href: "https://example.com" }, children: ["Contacto"] }]);
  const html = renderToStaticMarkup(<a href="/contact"><CmsText text={text} allowLinks={false} /></a>);
  assert.equal((html.match(/<a\b/g) ?? []).length, 1);
  assert.match(html, />Contacto<\/a>/);
});

test("untrusted stored markup stays inert instead of executing", () => {
  const html = renderToStaticMarkup(<CmsText text={'<span data-ss-text="1"><img src=x onerror="alert(1)"></span>'} />);
  assert.doesNotMatch(html, /<img/);
  assert.match(html, /&lt;img/);
});

test("legacy native italic and explicit removal render the same choice as the editor", () => {
  assert.match(renderToStaticMarkup(<CmsText text="Prevenir" nativeItalic />), /<em[^>]*>Prevenir<\/em>/);
  const normal = serializeCmsText([{ tag: "span", attrs: {}, children: ["Prevenir"] }]);
  assert.doesNotMatch(renderToStaticMarkup(<CmsText text={normal} nativeItalic />), /<em>/);
});
