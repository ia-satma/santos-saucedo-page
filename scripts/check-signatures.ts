import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { activeSignatureIds, createSignatureGenerator, signatureIds, signatureSize } from "../shared/signatureGenerator";

assert.deepEqual(signatureIds, ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18"]);
assert.deepEqual(activeSignatureIds, ["01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11", "12", "13", "14", "15", "16", "17", "18"]);
assert.deepEqual(signatureSize("03"), [600, 310]);
assert.deepEqual(signatureSize("11"), [600, 310]);
assert.deepEqual(signatureSize("12"), [640, 370]);
assert.deepEqual(signatureSize("18"), [640, 280]);
const generator = createSignatureGenerator({
  assetsUrl: "https://cms.example.test/signatures/assets/",
  data: {
    name: "Prueba <CMS>",
    email: "prueba@example.test",
    linkedin: "https://linkedin.example/test",
    facebook: "https://facebook.example/test",
    web: "qa.example.test",
    instagram: "@qa.test",
  },
});
for (const id of signatureIds) {
  const html = generator.build(id);
  assert.match(html, /<!DOCTYPE html>/);
  assert.match(html, /https:\/\/cms\.example\.test\/signatures\/assets\//);
  for (const [, asset] of html.matchAll(/\/signatures\/assets\/([^"?]+)/g)) {
    assert.equal(fs.existsSync(path.join("client/public/signatures/assets", asset)), true, `Falta el asset ${asset}`);
  }
  assert.doesNotMatch(html, /Prueba <CMS>/);
  assert.match(html, /Prueba &lt;CMS&gt;/);
  if (html.includes('alt="LinkedIn"')) assert.match(html, /href="https:\/\/linkedin\.example\/test"[^>]*target="_blank"/);
  if (html.includes('alt="Facebook"')) assert.match(html, /href="https:\/\/facebook\.example\/test"[^>]*target="_blank"/);
  if (Number(id) >= 12) {
    assert.match(html, /href="https:\/\/qa\.example\.test"/);
  }
}
for (const id of activeSignatureIds) {
  const body = generator.gmailBody(id);
  assert.match(body, /<table[^>]*role="presentation"/);
  assert.doesNotMatch(body, /position:absolute|<!DOCTYPE html>|<head/i);
  assert.match(body, /mailto:prueba@example\.test/);
  assert.match(body, /tel:\+528183352086/);
  assert.match(body, /https:\/\/cms\.example\.test\/signatures\/assets\//);
  if (id === "11") {
    assert.match(body, /1fmix7k1b1c\.png/);
    assert.match(body, /1xhtwt3k3t\.png/);
    assert.match(body, /1i1keubirs\.png/);
  }
}
const photoGenerator = createSignatureGenerator({ assetsUrl: "https://cms.example.test/signatures/assets/", photo: "/media/public/media/qa-photo.png" });
const photoBoxes: Record<string, [number, number]> = { "02": [99, 135], "05": [113, 135], "06": [113, 142], "07": [113, 192], "08": [113, 145], "10": [99, 141], "12": [170, 170] };
for (const id of Object.keys(photoBoxes)) {
  const photoHtml = photoGenerator.build(id);
  const photoMatch = photoHtml.match(/<img src="([^"]+)" data-signature-photo="true"[^>]*width="([\d.]+)" height="([\d.]+)"/);
  assert(photoMatch, `Falta la foto editable de la firma ${id}`);
  const photoUrl = new URL(photoMatch[1].replace(/&amp;/g, "&"));
  assert.equal(photoUrl.pathname, "/api/signature-photo");
  assert.equal(photoUrl.searchParams.get("source"), "/media/public/media/qa-photo.png");
  assert.equal(Number(photoUrl.searchParams.get("width")), photoBoxes[id][0]);
  assert.equal(Number(photoUrl.searchParams.get("height")), photoBoxes[id][1]);
  assert.equal(Number(photoMatch[2]), photoBoxes[id][0]);
  assert.equal(Number(photoMatch[3]), photoBoxes[id][1]);
  assert.match(photoHtml, /data-signature-photo="true"/);
}
console.log(`signature generator ok: ${signatureIds.length} templates`);
