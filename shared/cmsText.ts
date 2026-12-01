export type CmsTextNode = { tag: string; attrs: Record<string, string>; children: (string | CmsTextNode)[] };

const MAX_LENGTH = 60_000;
const MAX_NODES = 12_000;
const MAX_DEPTH = 14;
const tags = new Set(["p", "br", "strong", "em", "u", "s", "a", "span", "ul", "ol", "li", "blockquote", "h2", "h3"]);
const blockTags = new Set(["p", "ul", "ol", "li", "blockquote", "h2", "h3"]);
const invalidText = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\ufffe\uffff]|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const entities: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };

function invalid(): never { throw new Error("El texto tiene un formato no permitido."); }
function escape(value: string): string {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}
function decode(value: string): string {
  const result = value.replace(/&([^;\s&]*);|&/g, (match, entity: string | undefined) => {
    if (!entity) return invalid();
    if (Object.prototype.hasOwnProperty.call(entities, entity)) return entities[entity];
    if (!/^#(?:[0-9]+|x[0-9a-f]+)$/i.test(entity)) return invalid();
    const code = entity[1].toLowerCase() === "x" ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    if (!Number.isSafeInteger(code) || code < 1 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return invalid();
    return String.fromCodePoint(code);
  });
  if (invalidText.test(result)) return invalid();
  return result;
}

export function isSafeCmsTextLink(value: string): boolean {
  if (!value || value.length > 2048 || /[\x00-\x20\x7f\\<>"']/.test(value)) return false;
  if (/%(?:0[0-9a-f]|1[0-9a-f]|7f|5c)/i.test(value)) return false;
  if (value.startsWith("/") && !value.startsWith("//")) return !/^\/(?:%2f|%5c)/i.test(value);
  if (!/^(?:https?:\/\/|mailto:|tel:)/i.test(value)) return false;
  try {
    const url = new URL(value);
    if (url.username || url.password) return false;
    if (url.protocol === "http:" || url.protocol === "https:") return Boolean(url.hostname);
    return Boolean(url.pathname);
  } catch { return false; }
}

function validAttribute(tag: string, key: string, value: string): boolean {
  if (tag === "span" && key === "data-ss-font") return /^(serif|sans)$/.test(value);
  if (tag === "span" && key === "data-ss-size") return /^(small|normal|large|xlarge)$/.test(value);
  if (tag === "p" && key === "data-ss-align") return /^(left|center|right|justify)$/.test(value);
  if (tag === "a" && key === "href") return isSafeCmsTextLink(value);
  if (tag === "ol" && key === "start") return /^(?:[1-9][0-9]{0,2}|1000)$/.test(value);
  return false;
}

export function isCmsRichText(value: string): boolean {
  const opening = value.trimStart().match(/^<span\b([^>]*)/i);
  return Boolean(opening && /(?:^|\s)data-ss-text(?:\s*=|\s|$)/i.test(opening[1].replace(/"[^"]*"|'[^']*'/g, "")));
}

/** Only this versioned wrapper opts a string into formatting; ordinary HTML stays text. */
export function parseCmsText(value: string): CmsTextNode[] | null {
  if (!isCmsRichText(value)) return null;
  if (value.length > MAX_LENGTH || invalidText.test(value)) return invalid();
  const source = value.trim();
  const opening = source.match(/^<span\s+data-ss-text\s*=\s*(?:"1"|'1')\s*>/i);
  if (!opening || !/<\/span>$/i.test(source)) return invalid();
  const html = source.slice(opening[0].length, -7);
  const root: CmsTextNode = { tag: "span", attrs: {}, children: [] };
  const stack = [root];
  let index = 0;
  let count = 0;
  while (index < html.length) {
    const parent = stack[stack.length - 1];
    if (html[index] !== "<") {
      if (++count > MAX_NODES) return invalid();
      const end = html.indexOf("<", index);
      const text = decode(html.slice(index, end < 0 ? html.length : end));
      if ((parent.tag === "ul" || parent.tag === "ol") && text.trim()) return invalid();
      parent.children.push(text);
      index = end < 0 ? html.length : end;
      continue;
    }
    const end = html.indexOf(">", index);
    if (end < 0) return invalid();
    const token = html.slice(index, end + 1);
    index = end + 1;
    const closing = token.match(/^<\/([a-z][a-z0-9]*)\s*>$/i);
    if (closing) {
      if (stack.length === 1 || parent.tag !== closing[1].toLowerCase()) return invalid();
      stack.pop();
      continue;
    }
    if (++count > MAX_NODES) return invalid();
    const selfClosing = token.endsWith("/>");
    const content = token.slice(1, selfClosing ? -2 : -1);
    const name = content.match(/^([a-z][a-z0-9]*)/i);
    if (!name) return invalid();
    const tag = name[1].toLowerCase();
    if (!tags.has(tag) || (selfClosing && tag !== "br")) return invalid();
    if ((parent.tag === "ul" || parent.tag === "ol") && tag !== "li") return invalid();
    if (tag === "li" && parent.tag !== "ul" && parent.tag !== "ol") return invalid();
    if (stack.length > 1 && tag !== "li" && blockTags.has(tag) && !["li", "blockquote"].includes(parent.tag)) return invalid();
    if (tag === "a" && stack.some(node => node !== root && node.tag === "a")) return invalid();
    const attrs: Record<string, string> = {};
    let rest = content.slice(name[0].length);
    while (rest.trim()) {
      const attribute = rest.match(/^\s+([a-z][a-z0-9-]*)\s*=\s*(?:"([^"<>]*)"|'([^'<>]*)')/i);
      if (!attribute) return invalid();
      const key = attribute[1].toLowerCase();
      const text = decode(attribute[2] ?? attribute[3]);
      if (Object.prototype.hasOwnProperty.call(attrs, key) || !validAttribute(tag, key, text)) return invalid();
      attrs[key] = text;
      rest = rest.slice(attribute[0].length);
    }
    if (tag === "a" && !attrs.href) return invalid();
    const node: CmsTextNode = { tag, attrs, children: [] };
    parent.children.push(node);
    if (tag !== "br") {
      if (stack.length > MAX_DEPTH) return invalid();
      stack.push(node);
    }
  }
  if (stack.length !== 1 || root.children.some(node => typeof node === "string")) return invalid();
  return root.children as CmsTextNode[];
}

export function serializeCmsText(nodes: CmsTextNode[]): string {
  let count = 0;
  function render(node: string | CmsTextNode, depth: number): string {
    if (++count > MAX_NODES) return invalid();
    if (typeof node === "string") {
      if (invalidText.test(node)) return invalid();
      return escape(node);
    }
    if (depth > MAX_DEPTH) return invalid();
    if (!node || !tags.has(node.tag) || !node.attrs || !Array.isArray(node.children)) return invalid();
    const attributes = Object.entries(node.attrs).map(([key, value]) => {
      if (typeof value !== "string" || !validAttribute(node.tag, key, value)) return invalid();
      return ` ${key}="${escape(value)}"`;
    }).join("");
    if (node.tag === "br") {
      if (node.children.length) return invalid();
      return "<br>";
    }
    return `<${node.tag}${attributes}>${node.children.map(child => render(child, depth + 1)).join("")}</${node.tag}>`;
  }
  const value = `<span data-ss-text="1">${nodes.map(node => render(node, 1)).join("")}</span>`;
  parseCmsText(value);
  return value;
}

export function cmsPlainText(value: string): string {
  let nodes: CmsTextNode[] | null;
  try { nodes = parseCmsText(value); } catch { return value; }
  if (!nodes) return value
    .replace(/\[([^\]\n]+)\]\((?:https?:\/\/|mailto:|tel:|\/(?!\/))[^\s)]+\)/g, "$1")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/(^|[\s(])_([^_\n]+)_(?=$|[\s).,!?:;])/g, "$1$2");
  function text(node: string | CmsTextNode): string {
    if (typeof node === "string") return node;
    if (node.tag === "br") return "\n";
    const value = node.children.map(text).join("");
    return blockTags.has(node.tag) ? `${value}\n` : value;
  }
  return nodes.map(text).join("").replace(/\n{3,}/g, "\n\n").replace(/\n$/, "");
}

export function isCmsFormattingField(section: string, path: string[]): boolean {
  if (["seo", "theme", "layout", "integrations", "voice", "contactData", "links", "media", "officeLabels", "practice-names", "practice-short-names"].includes(section)) return false;
  const fields = path.filter(part => !/^\d+$/.test(part) && !/^(es|en|de|zh|ko|ja|ar|ru|fr|it)$/.test(part));
  const field = fields.at(-1) ?? "";
  if (section === "v3" && fields.includes("media")) return false;
  if (!field || fields.some(part => /^(seo|attrs|altByLanguage|words|practiceWords)$/i.test(part))) return false;
  if (fields.includes("hero") && field === "tagline") return false;
  if (/(?:url|href|path|slug|locale|email|phone|tel|whatsapp|aria|alt|placeholder|favicon|poster|image|video|logo|code|token|password|secret|font|color|focal|crop)/i.test(field)) return false;
  if (/^(id|enabled|visible|published|order|version|value|entitiesValue|pos|suffix|noindex|type|format|date|year|lastUpdated|expiresAt|validityMonths|band|level|latitude|longitude|zoom|speed|duration|delay|size|width|height|target|rel|since|address|hoursDetails|salaryRange|skipToMain|skipToNav)$/i.test(field)) return false;
  if (section === "navigation" && /^(id|pageId|kind|route|external|openInNewTab)$/.test(field)) return false;
  return true;
}
