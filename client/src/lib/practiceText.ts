import { parseCmsText, serializeCmsText } from "../../../shared/cmsText";

export interface PracticeText {
  tagline: string | null;
  intro: string[];
  services: { title: string; paragraphs: string[] }[];
}

/** Keep existing Markdown and the CMS editor's structured headings on the same public sections. */
export function parsePracticeText(text: string): PracticeText {
  const result: PracticeText = { tagline: null, intro: [], services: [] };
  try {
    const nodes = parseCmsText(text);
    if (nodes) {
      for (const node of nodes) {
        if (node.tag === "h2" || node.tag === "h3") {
          const title = serializeCmsText([{ tag: "span", attrs: {}, children: node.children }]);
          if (node.tag === "h2" && !result.tagline && !result.intro.length && !result.services.length) result.tagline = title;
          else result.services.push({ title, paragraphs: [] });
        } else {
          const paragraph = serializeCmsText([node]);
          if (result.services.length) result.services[result.services.length - 1].paragraphs.push(paragraph);
          else result.intro.push(paragraph);
        }
      }
      return result;
    }
  } catch {
    // Malformed stored formatting stays inert in CmsText rather than breaking the route.
    return { ...result, intro: [text] };
  }
  const blocks = text.split(/\n\s*\n/).map(block => block.trim()).filter(Boolean);
  for (const block of blocks) {
    const [firstLine, ...restLines] = block.split("\n");
    const rest = restLines.join(" ").trim();
    if (/^##\s/.test(firstLine)) {
      result.services.push({ title: firstLine.replace(/^##\s+/, "").trim(), paragraphs: rest ? [rest] : [] });
    } else if (/^#\s/.test(firstLine) && !result.tagline && !result.intro.length && !result.services.length) {
      result.tagline = firstLine.replace(/^#\s+/, "").trim();
      if (rest) result.intro.push(rest);
    } else if (result.services.length) result.services[result.services.length - 1].paragraphs.push(block);
    else result.intro.push(block);
  }
  return result;
}
