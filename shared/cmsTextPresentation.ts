import { isCmsRichText, serializeCmsText, type CmsTextNode } from "./cmsText";

export type CmsTextPresentation = {
  font: "serif" | "sans";
  weight: number;
  italic?: boolean;
  align?: "start" | "justify" | "center";
  uppercase?: boolean;
  legal?: boolean;
  boldWeight?: number;
};

const heading: CmsTextPresentation = { font: "serif", weight: 300, align: "start" };
const lead: CmsTextPresentation = { font: "serif", weight: 400, align: "justify" };
const body: CmsTextPresentation = { font: "sans", weight: 400, align: "justify" };
const label: CmsTextPresentation = { font: "sans", weight: 500, align: "start", uppercase: true };

/** Component typography is presentation, not a bold/italic mark to write on every save. */
export function getCmsTextPresentation(section: string, path: (string | number)[]): CmsTextPresentation {
  const fields = path.map(String).filter(key => !/^(es|en|de|zh|ko|ja|ar|ru|fr|it)$/.test(key));
  const key = fields.at(-1) || "";
  const dotted = fields.join(".");
  if ((section === "about" && /^priority\.\d+\./.test(dotted)) || (section === "v3" && /^firma\.lema\.\d+\./.test(dotted))) {
    return { ...heading, italic: key === "em" };
  }
  if (section === "home") {
    if (fields[0] === "extranjeras" || fields[0] === "monitor") {
      if (key === "title") return { ...heading, boldWeight: 700 };
      if (dotted === "monitor.intro") return { ...lead, align: "start", boldWeight: 700 };
      if (dotted === "extranjeras.body") return { ...body, align: "start", boldWeight: 700 };
    }
    if (dotted === "hero.firma") return heading;
    if (fields[0] === "hero" && fields[1] === "place") return { ...label, align: "center" };
    if (dotted === "firma.title" || dotted === "creemos.quote") return heading;
    if (dotted === "firma.caption") return body;
    if (fields[0] === "creemos" && fields[1] === "body") return { font: "sans", weight: 350, align: "start" };
    if (dotted === "practicas.entrada") return lead;
    if (fields[0] === "practicas" && fields[1] === "items") return key === "title" ? { ...heading, weight: 400 } : { ...body, weight: 350 };
  }
  if (section === "about") {
    if (dotted === "heroLead") return lead;
    if (fields[0] === "values" && key === "title") return { ...heading, weight: 400 };
    if (fields[0] === "priorityNotes") return { ...body, weight: 350 };
    if (["bighorn", "response"].includes(fields[0]) && ["p", "desc", "instr", "nota"].includes(key)) return { ...body, weight: 350 };
    if (key === "boardCaption" || key === "cajetin" || key === "parte" || key === "tag" || fields[0] === "stats") return label;
  }
  if (["privacy", "terms"].includes(section) && fields.includes("sections") && key === "content") return { ...body, legal: true };
  if ((section === "navigation" && ["footerItems", "legalItems"].includes(fields[0])) || (section === "chrome" && fields[0] === "footer")) return { font: "sans", weight: 400, align: "start" };
  if (section === "navigation" || section === "chrome") return label;
  if (/^(?:title|titleEs|heroTitle|valuesTitle|workTitle|cultureTitle|titulo|tituloEs|h|nom|name|nameEs|nombre|partnersTitle|associatesTitle|positionsTitle|applyTitle|ctaTitle)$/.test(key)) return heading;
  if (/^(?:subtitle|heroSubtitle|heroLead|lead|entrada|intro)$/.test(key)) return lead;
  if (/^(?:label|etiqueta|boton|botón|button|cta|ver|nextLabel|siguiente|caption|boardCaption|cap|cuadroCap|cajetin|parte|tag|listaLabel)$/.test(key) || /(?:Label|Caption|Cap)$/.test(key)) return label;
  if (/^(?:body|text|textEs|content|description|descriptionEs|fullDescription|fullDescriptionEs|introText|historyText1|historyText2|heroParagraph|boardText|p|nota|note|instructions|paragraphs)$/.test(key)) return body;
  return { font: "sans", weight: 400, align: "start" };
}

function legalNodes(value: string): CmsTextNode[] {
  const result: CmsTextNode[] = [];
  for (const block of value.split(/\n{2,}/)) {
    const lines = block.split("\n");
    let paragraph: string[] = [];
    let items: string[] = [];
    const flushParagraph = () => {
      if (paragraph.length) result.push({ tag: "p", attrs: {}, children: paragraph.flatMap((line, index) => [...(index ? [{ tag: "br", attrs: {}, children: [] } as CmsTextNode] : []), line]) });
      paragraph = [];
    };
    const flushItems = () => {
      if (items.length) result.push({ tag: "ul", attrs: {}, children: items.map(text => ({ tag: "li", attrs: {}, children: [{ tag: "p", attrs: {}, children: [text] }] })) });
      items = [];
    };
    lines.forEach((line, index) => {
      if (line.startsWith("• ")) { flushParagraph(); items.push(line.slice(2)); }
      else if (index < lines.length - 1 && /[:：]\s*$/.test(line) && line.trim().length <= 90) {
        flushItems(); flushParagraph();
        result.push({ tag: "p", attrs: {}, children: [{ tag: "strong", attrs: {}, children: [line] }] });
      } else { flushItems(); paragraph.push(line); }
    });
    flushParagraph(); flushItems();
  }
  return result;
}

/** Old plain fields inherit the existing design; rich values express the editor's choice. */
export function textWithNativeFormatting(value: string, presentation?: CmsTextPresentation): string {
  if (!value || isCmsRichText(value)) return value;
  if (presentation?.italic) return serializeCmsText([{ tag: "span", attrs: {}, children: [{ tag: "em", attrs: {}, children: [value] }] }]);
  if (presentation?.legal) return serializeCmsText(legalNodes(value));
  return value;
}
