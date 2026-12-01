import React, { Fragment, type CSSProperties, type ReactNode } from "react";
import { cmsPlainText, isCmsRichText, parseCmsText, type CmsTextNode } from "@shared/cmsText";
import { textWithNativeFormatting } from "@shared/cmsTextPresentation";

const fonts = { serif: "var(--font-serif)", sans: "var(--font-sans)" };
const sizes = { small: "0.875em", normal: "1em", large: "1.125em", xlarge: "1.25em" };
const blocks = new Set(["p", "ul", "ol", "li", "blockquote", "h2", "h3"]);

// Inline spans keep the surrounding heading, paragraph or button valid and responsive.
function renderNodes(nodes: Array<string | CmsTextNode>, allowLinks: boolean, ordered = false): ReactNode {
  return nodes.map((node, index) => {
    if (typeof node === "string") return <Fragment key={index}>{node}</Fragment>;
    const content = renderNodes(node.children, allowLinks, node.tag === "ol");
    if (node.tag === "br") return <br key={index} />;
    if (node.tag === "strong") return <strong key={index}>{content}</strong>;
    if (node.tag === "em") return <em key={index} style={{ fontWeight: "inherit" }}>{content}</em>;
    if (node.tag === "u") return <u key={index}>{content}</u>;
    if (node.tag === "s") return <s key={index}>{content}</s>;
    if (node.tag === "a") return allowLinks
      ? <a key={index} href={node.attrs.href} rel="noopener noreferrer" className="underline underline-offset-4">{content}</a>
      : <Fragment key={index}>{content}</Fragment>;
    const style: CSSProperties = {
      fontFamily: fonts[node.attrs["data-ss-font"] as keyof typeof fonts],
      fontSize: sizes[node.attrs["data-ss-size"] as keyof typeof sizes],
      textAlign: node.attrs["data-ss-align"] as CSSProperties["textAlign"],
      ...(blocks.has(node.tag) ? { display: "block", overflowWrap: "anywhere" } : {}),
      ...(node.tag === "ol" ? { counterReset: `list-item ${Number(node.attrs.start || 1) - 1}` } : {}),
      ...(node.tag === "li" ? { display: "list-item", marginInlineStart: "1.25em", listStyleType: ordered ? "decimal" : "disc" } : {}),
      ...(node.tag === "blockquote" ? { borderInlineStart: "2px solid currentColor", paddingInlineStart: "0.75em" } : {}),
      ...(["h2", "h3"].includes(node.tag) ? { fontWeight: 600 } : {}),
    };
    return <span key={index} style={style} role={node.tag === "ul" || node.tag === "ol" ? "list" : node.tag === "li" ? "listitem" : undefined}>{content}</span>;
  });
}

export function CmsText({ text, allowLinks = true, nativeItalic = false }: { text: string; allowLinks?: boolean; nativeItalic?: boolean }) {
  try {
    const nodes = parseCmsText(textWithNativeFormatting(text, nativeItalic ? { font: "serif", weight: 300, italic: true } : undefined));
    return <>{nodes ? renderNodes(nodes, allowLinks) : text}</>;
  } catch {
    // Invalid stored markup remains inert text, including in older snapshots.
    return <>{text}</>;
  }
}

export function cmsText(value: ReactNode, allowLinks = true): ReactNode {
  return typeof value === "string" && isCmsRichText(value) ? <CmsText text={value} allowLinks={allowLinks} /> : value;
}

export function cmsTextLabel(value: string | undefined): string | undefined {
  return value === undefined ? value : cmsPlainText(value);
}

/** Keep the original word-by-word motion while carrying each word's formatting. */
export function cmsTextWords(text: string): ReactNode[] {
  const words: ReactNode[] = [];
  let word: ReactNode[] = [];
  function finish() { if (word.length) { words.push(<Fragment key={words.length}>{word}</Fragment>); word = []; } }
  function visit(nodes: Array<string | CmsTextNode>, marks: CmsTextNode[] = []) {
    for (const node of nodes) {
      if (typeof node !== "string") {
        if (blocks.has(node.tag) || node.tag === "br") finish();
        visit(node.children, blocks.has(node.tag) ? marks : [...marks, node]);
        if (blocks.has(node.tag)) finish();
        continue;
      }
      for (const part of node.split(/(\s+)/)) {
        if (/^\s+$/.test(part)) { finish(); continue; }
        if (!part) continue;
        const styled = marks.reduceRight<Array<string | CmsTextNode>>((children, mark) => [{ ...mark, children }], [part]);
        word.push(<Fragment key={word.length}>{renderNodes(styled, false)}</Fragment>);
      }
    }
  }
  try {
    const nodes = parseCmsText(text);
    if (!nodes) return text.split(/\s+/).filter(Boolean);
    visit(nodes); finish();
    return words;
  } catch { return [text]; }
}
