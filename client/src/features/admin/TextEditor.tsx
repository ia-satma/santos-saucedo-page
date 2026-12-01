import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { Mark, type JSONContent } from "@tiptap/core";
import { history } from "@tiptap/pm/history";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, Underline, Strikethrough, List, ListOrdered, Quote, Link2, Undo2, Redo2, Eraser, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormattedText } from "@/components/editorial/FormattedText";
import { isCmsRichText, isSafeCmsTextLink, parseCmsText, serializeCmsText, type CmsTextNode } from "@shared/cmsText";
import { textWithNativeFormatting, type CmsTextPresentation } from "@shared/cmsTextPresentation";
import "./text-editor.css";

const fonts = { serif: "var(--font-serif)", sans: "var(--font-sans)" };
const sizes = { small: ".875em", normal: "1em", large: "1.125em", xlarge: "1.25em" };
const alignments = ["left", "center", "right", "justify"];
const presentationStyle = (presentation?: CmsTextPresentation): CSSProperties | undefined => presentation && ({
  fontFamily: fonts[presentation.font],
  fontWeight: presentation.weight,
  textAlign: presentation.align,
  textTransform: presentation.uppercase ? "uppercase" : "none",
  "--cms-text-bold-weight": presentation.boldWeight ?? 500,
} as CSSProperties);
const element = (tag: string, children: Array<string | CmsTextNode>, attrs: Record<string, string> = {}): CmsTextNode => ({ tag, attrs, children });
const TextStyle = Mark.create({
  name: "ssStyle",
  addAttributes() {
    return {
      font: { default: null, parseHTML: el => Object.hasOwn(fonts, el.getAttribute("data-ss-font") || "") ? el.getAttribute("data-ss-font") : null, renderHTML: attrs => Object.hasOwn(fonts, attrs.font) ? { "data-ss-font": attrs.font } : {} },
      size: { default: null, parseHTML: el => Object.hasOwn(sizes, el.getAttribute("data-ss-size") || "") ? el.getAttribute("data-ss-size") : null, renderHTML: attrs => Object.hasOwn(sizes, attrs.size) ? { "data-ss-size": attrs.size } : {} },
    };
  },
  parseHTML() { return [{ tag: "span[data-ss-font]" }, { tag: "span[data-ss-size]" }]; },
  renderHTML({ HTMLAttributes }) {
    const font = HTMLAttributes["data-ss-font"] as keyof typeof fonts;
    const size = HTMLAttributes["data-ss-size"] as keyof typeof sizes;
    return ["span", { ...HTMLAttributes, style: `${Object.hasOwn(fonts, font) ? `font-family:${fonts[font]};` : ""}${Object.hasOwn(sizes, size) ? `font-size:${sizes[size]};` : ""}` }, 0];
  },
  addGlobalAttributes() {
    return [{ types: ["paragraph"], attributes: {
      ssAlign: { default: null, parseHTML: el => alignments.includes(el.getAttribute("data-ss-align") || "") ? el.getAttribute("data-ss-align") : null,
        renderHTML: attrs => alignments.includes(attrs.ssAlign) ? { "data-ss-align": attrs.ssAlign, style: `text-align:${attrs.ssAlign}` } : {} },
    } }];
  },
});

function inlineNodes(nodes: Array<string | CmsTextNode>, marks: NonNullable<JSONContent["marks"]> = []): JSONContent[] {
  return nodes.flatMap(node => {
    if (typeof node === "string") return node ? [{ type: "text", text: node, ...(marks.length ? { marks } : {}) }] : [];
    if (node.tag === "br") return [{ type: "hardBreak" }];
    const markType = ({ strong: "bold", em: "italic", u: "underline", s: "strike", a: "link", span: "ssStyle" } as Record<string, string>)[node.tag];
    const attrs = node.tag === "a" ? { href: node.attrs.href } : node.tag === "span" ? { ...(node.attrs["data-ss-font"] ? { font: node.attrs["data-ss-font"] } : {}), ...(node.attrs["data-ss-size"] ? { size: node.attrs["data-ss-size"] } : {}) } : undefined;
    const existing = marks.find(mark => mark.type === markType);
    return inlineNodes(node.children, markType ? [...marks.filter(mark => mark.type !== markType), { type: markType, ...(attrs ? { attrs: { ...existing?.attrs, ...attrs } } : {}) }] : marks);
  });
}
function blockNode(node: CmsTextNode): JSONContent {
  const type = ({ p: "paragraph", h2: "heading", h3: "heading", ul: "bulletList", ol: "orderedList", li: "listItem", blockquote: "blockquote" } as Record<string, string>)[node.tag];
  const attrs = { ...(node.tag === "h2" || node.tag === "h3" ? { level: Number(node.tag[1]) } : {}), ...(node.attrs["data-ss-align"] ? { ssAlign: node.attrs["data-ss-align"] } : {}), ...(node.tag === "ol" ? { start: Number(node.attrs.start || 1) } : {}) };
  if (type === "paragraph" || type === "heading") return { type, attrs, content: inlineNodes(node.children) };
  return { type, attrs, content: node.children.flatMap(child => typeof child === "string" ? (child ? [{ type: "paragraph", content: [{ type: "text", text: child }] }] : []) : [blockNode(child)]) };
}
function markdownInline(text: string, allowLinks = true): JSONContent[] {
  return text.split(/(\*\*[^*\n]+\*\*|_[^_\n]+_|\[[^\]\n]+\]\([^\s)]+\))/g).filter(Boolean).map(part => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (part.startsWith("**") && part.endsWith("**")) return { type: "text", text: part.slice(2, -2), marks: [{ type: "bold" }] };
    if (part.startsWith("_") && part.endsWith("_")) return { type: "text", text: part.slice(1, -1), marks: [{ type: "italic" }] };
    if (allowLinks && link && isSafeCmsTextLink(link[2])) return { type: "text", text: link[1], marks: [{ type: "link", attrs: { href: link[2] } }] };
    return { type: "text", text: part };
  });
}
function plainDocument(text: string): JSONContent {
  return { type: "doc", content: text.split("\n\n").map(block => ({
    type: "paragraph", content: block.split("\n").flatMap((line, index) => [
      ...(index ? [{ type: "hardBreak" }] : []), ...(line ? [{ type: "text", text: line }] : []),
    ]),
  })) };
}
function textDocument(value: string, inline: boolean): JSONContent {
  const rich = parseCmsText(value);
  if (rich) {
    if (inline) return { type: "doc", content: [{ type: "paragraph", content: rich.flatMap((node, index) => [...(index && /^(p|h2|h3|ul|ol|blockquote)$/.test(node.tag) ? [{ type: "hardBreak" }] : []), ...inlineNodes([node])]).map(node => ({ ...node, marks: node.marks?.filter(mark => mark.type !== "link") })) }] };
    const content: JSONContent[] = [];
    let pending: Array<string | CmsTextNode> = [];
    const flush = () => { if (pending.length) { content.push({ type: "paragraph", content: inlineNodes(pending) }); pending = []; } };
    for (const node of rich) {
      if (typeof node !== "string" && /^(p|h2|h3|ul|ol|blockquote)$/.test(node.tag)) { flush(); content.push(blockNode(node)); }
      else pending.push(node);
    }
    flush();
    return { type: "doc", content: content.length ? content : [{ type: "paragraph" }] };
  }
  return { type: "doc", content: value.split("\n\n").map(block => {
    if (!inline && /^#{1,3}\s/.test(block)) return { type: "heading", attrs: { level: 2 }, content: markdownInline(block.replace(/^#{1,3}\s+/, "")) };
    if (!inline && block.trim().split("\n").every(line => /^\s*[-*]\s/.test(line))) return { type: "bulletList", content: block.trim().split("\n").map(line => ({ type: "listItem", content: [{ type: "paragraph", content: markdownInline(line.replace(/^\s*[-*]\s/, "")) }] })) };
    return { type: "paragraph", content: block.split("\n").flatMap((line, index) => [...(index ? [{ type: "hardBreak" }] : []), ...markdownInline(line, !inline)]) };
  }) };
}
function cmsNodes(node: JSONContent): Array<string | CmsTextNode> {
  if (node.type === "text") {
    let result: string | CmsTextNode = node.text || "";
    for (const mark of [...(node.marks ?? [])].reverse()) {
      const tag = ({ bold: "strong", italic: "em", underline: "u", strike: "s", link: "a", ssStyle: "span" } as Record<string, string>)[mark.type];
      if (!tag) continue;
      const attrs: Record<string, string> = {};
      if (mark.type === "link") attrs.href = mark.attrs?.href;
      if (mark.type === "ssStyle") {
        if (Object.hasOwn(fonts, mark.attrs?.font)) attrs["data-ss-font"] = mark.attrs!.font;
        if (Object.hasOwn(sizes, mark.attrs?.size)) attrs["data-ss-size"] = mark.attrs!.size;
        if (!Object.keys(attrs).length) continue;
      }
      result = element(tag, [result], attrs);
    }
    return [result];
  }
  if (node.type === "hardBreak") return [element("br", [])];
  const children = (node.content ?? []).flatMap(cmsNodes);
  if (node.type === "doc") return children;
  const tag = node.type === "heading" ? `h${node.attrs?.level === 3 ? 3 : 2}` : ({ paragraph: "p", bulletList: "ul", orderedList: "ol", listItem: "li", blockquote: "blockquote" } as Record<string, string>)[node.type || ""];
  const attrs: Record<string, string> = {};
  if (alignments.includes(node.attrs?.ssAlign)) attrs["data-ss-align"] = node.attrs!.ssAlign;
  if (node.type === "orderedList" && node.attrs?.start > 1) attrs.start = String(node.attrs!.start);
  return tag ? [element(tag, children, attrs)] : children;
}
function storedText(document: JSONContent, inline: boolean, keepRich = false): string {
  const formatted = (document.content ?? []).some(node => node.type !== "paragraph" || node.attrs?.ssAlign || node.content?.some(child => child.marks?.some(mark => mark.type !== "ssStyle" || mark.attrs?.font || mark.attrs?.size)));
  if (!formatted && !keepRich) return (document.content ?? []).map(node => (node.content ?? []).map(child => child.type === "hardBreak" ? "\n" : child.text || "").join("")).join("\n\n");
  const nodes = cmsNodes(document);
  return serializeCmsText(inline ? [element("span", nodes.flatMap((node, index) => typeof node === "string" ? [node] : [...(index ? [element("br", [])] : []), ...node.children]))] : nodes.filter((node): node is CmsTextNode => typeof node !== "string"));
}

type TextEditorProps = {
  value: string; onChange: (value: string) => void; id?: string; placeholder?: string; rows?: number;
  label?: string; inline?: boolean; multiline?: boolean; onBlur?: () => void;
  presentation?: CmsTextPresentation;
};

function ActiveTextEditor({ value, onChange, onBlur, id, placeholder, rows = 10, label, inline = false, presentation }: TextEditorProps) {
  const generatedId = useId();
  const editorId = id || `${generatedId}-editor`;
  const lastValue = useRef(value);
  const presentationKey = JSON.stringify(presentation ?? {});
  const lastPresentation = useRef(presentationKey);
  const onChangeRef = useRef(onChange); onChangeRef.current = onChange;
  const onBlurRef = useRef(onBlur); onBlurRef.current = onBlur;
  const [initial] = useState(() => {
    try { return { content: textDocument(textWithNativeFormatting(value, presentation), inline), error: "" }; }
    catch { return { content: plainDocument(value), error: "No se pudo cargar el formato. El contenido completo se conserva para que puedas corregirlo." }; }
  });
  const [error, setError] = useState(initial.error);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const editor = useEditor({
    extensions: [StarterKit.configure({
      heading: inline ? false : { levels: [2, 3] }, bulletList: inline ? false : {}, orderedList: inline ? false : {}, listItem: inline ? false : {}, blockquote: inline ? false : {},
      code: false, codeBlock: false, horizontalRule: false, trailingNode: false,
      link: inline ? false : { autolink: false, openOnClick: false, isAllowedUri: href => isSafeCmsTextLink(href) },
    }), TextStyle],
    content: initial.content, immediatelyRender: false, autofocus: "end",
    editorProps: {
      attributes: { id: editorId, role: "textbox", "aria-label": label || placeholder || "Contenido", "aria-multiline": "true", "aria-describedby": `${generatedId}-help`, style: `min-height:${inline ? 3 : Math.min(18, Math.max(5, rows)) * 1.4}rem`,
        class: "w-full min-w-0 max-w-full break-words whitespace-pre-wrap [overflow-wrap:anywhere] px-3 py-3 text-sm leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary [&_p+p]:mt-2 [&_h2]:text-xl [&_h3]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6 [&_blockquote]:border-s-2 [&_blockquote]:ps-3 [&_a]:underline" },
      handleKeyDown: (_view, event) => { if (inline && event.key === "Enter" && !event.isComposing) { editor?.chain().focus().setHardBreak().run(); return true; } return false; },
    },
    onBlur: () => onBlurRef.current?.(),
    onUpdate: ({ editor }) => {
      let next: string;
      try { next = storedText(editor.getJSON(), inline, Boolean(presentation?.italic || presentation?.legal) || isCmsRichText(lastValue.current)); setError(""); }
      catch {
        next = editor.getText({ blockSeparator: inline ? "\n" : "\n\n" });
        editor.commands.setContent(plainDocument(next), { emitUpdate: false });
        setError("El contenido completo se conservó sin formato porque superaba el límite o incluía un formato no compatible. Revisa el texto y guarda los cambios.");
      }
      lastValue.current = next;
      onChangeRef.current(next);
    },
  });
  useEffect(() => {
    if (!editor || (value === lastValue.current && presentationKey === lastPresentation.current)) return;
    try { editor.commands.setContent(textDocument(textWithNativeFormatting(value, presentation), inline), { emitUpdate: false }); setError(""); }
    catch {
      editor.commands.setContent(plainDocument(value), { emitUpdate: false });
      setError("No se pudo cargar el formato. El contenido completo se conserva para que puedas corregirlo.");
    }
    lastValue.current = value;
    lastPresentation.current = presentationKey;
    setLinkOpen(false);
    editor.unregisterPlugin("history");
    editor.registerPlugin(history());
  }, [editor, value, inline, presentationKey, presentation]);
  const state = useEditorState({ editor, selector: ({ editor }) => editor && ({
    bold: editor.isActive("bold"), italic: editor.isActive("italic"), underline: editor.isActive("underline"), strike: editor.isActive("strike"),
    bulletList: editor.isActive("bulletList"), orderedList: editor.isActive("orderedList"), blockquote: editor.isActive("blockquote"),
    heading2: editor.isActive("heading", { level: 2 }), heading3: editor.isActive("heading", { level: 3 }), link: editor.isActive("link"),
    style: editor.getAttributes("ssStyle"), align: editor.getAttributes("paragraph").ssAlign || "",
    undo: editor.can().undo(), redo: editor.can().redo(),
  }) });
  if (!editor) return <p role="status" className="p-3 text-sm text-muted-foreground">Cargando editor…</p>;
  const controls = [
    { label: "Negrita", icon: Bold, active: state?.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Cursiva", icon: Italic, active: state?.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Subrayado", icon: Underline, active: state?.underline, run: () => editor.chain().focus().toggleUnderline().run() },
    { label: "Tachado", icon: Strikethrough, active: state?.strike, run: () => editor.chain().focus().toggleStrike().run() },
    ...(!inline ? [
      { label: "Subtítulo", text: "T2", active: state?.heading2, run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
      { label: "Encabezado secundario", text: "T3", active: state?.heading3, run: () => editor.chain().focus().toggleHeading({ level: 3 }).run() },
      { label: "Lista con viñetas", icon: List, active: state?.bulletList, run: () => editor.chain().focus().toggleBulletList().run() },
      { label: "Lista numerada", icon: ListOrdered, active: state?.orderedList, run: () => editor.chain().focus().toggleOrderedList().run() },
      { label: "Cita", icon: Quote, active: state?.blockquote, run: () => editor.chain().focus().toggleBlockquote().run() },
      { label: "Añadir o editar enlace", icon: Link2, active: state?.link || linkOpen, run: () => { setLink(editor.getAttributes("link").href || ""); setLinkOpen(!linkOpen); setError(""); } },
    ] : []),
    { label: "Deshacer", icon: Undo2, unavailable: !state?.undo, run: () => editor.chain().focus().undo().run() },
    { label: "Rehacer", icon: Redo2, unavailable: !state?.redo, run: () => editor.chain().focus().redo().run() },
    { label: "Quitar formato", icon: Eraser, run: () => editor.chain().focus().unsetAllMarks().clearNodes().updateAttributes("paragraph", { ssAlign: null }).run() },
  ];
  const changeStyle = (key: "font" | "size", value: string) => {
    const attrs = { ...editor.getAttributes("ssStyle"), [key]: value || null };
    if (!attrs.font && !attrs.size) editor.chain().focus().unsetMark("ssStyle").run();
    else editor.chain().focus().setMark("ssStyle", attrs).run();
  };
  const applyLink = () => {
    if (!isSafeCmsTextLink(link.trim())) return setError("Usa un enlace https://, http://, mailto:, tel: o una ruta del sitio.");
    editor.chain().focus().extendMarkRange("link").setLink({ href: link.trim() }).run(); setLinkOpen(false); setError("");
  };
  return <div className="min-w-0 max-w-full overflow-hidden rounded-md border bg-background">
    <div role="group" aria-label="Formato del texto" className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 p-1.5">
      {controls.map(({ label, icon: Icon, text, active, unavailable, run }) => <Button key={label} type="button" variant="ghost" size="sm" className="min-h-9 min-w-9 px-2" aria-label={label} title={label} aria-pressed={Boolean(active)} disabled={unavailable} onMouseDown={event => event.preventDefault()} onClick={run}>{Icon ? <Icon aria-hidden="true" /> : <span aria-hidden="true">{text}</span>}</Button>)}
    </div>
    <div className="flex flex-wrap items-end gap-3 border-b px-3 py-2">
      <div className="min-w-0"><Label className="text-xs" htmlFor={`${generatedId}-font`}>Tipografía</Label><select id={`${generatedId}-font`} className="block max-w-full rounded border bg-background px-2 py-1 text-sm" value={state?.style?.font || ""} onChange={event => changeStyle("font", event.target.value)}><option value="">Original del sitio{presentation ? ` · ${presentation.font === "serif" ? "Newsreader" : "Hanken Grotesk"}` : ""}</option><option value="serif">Newsreader · títulos</option><option value="sans">Hanken Grotesk · texto</option></select></div>
      <div><Label className="text-xs" htmlFor={`${generatedId}-size`}>Tamaño</Label><select id={`${generatedId}-size`} className="block rounded border bg-background px-2 py-1 text-sm" value={state?.style?.size || ""} onChange={event => changeStyle("size", event.target.value)}><option value="">Original</option><option value="small">Pequeño</option><option value="normal">Normal</option><option value="large">Grande</option><option value="xlarge">Muy grande</option></select></div>
      {!inline && <div><Label className="text-xs" htmlFor={`${generatedId}-align`}>Alineación</Label><select id={`${generatedId}-align`} disabled={editor.isActive("heading")} className="block rounded border bg-background px-2 py-1 text-sm" value={state?.align || ""} onChange={event => editor.chain().focus().updateAttributes("paragraph", { ssAlign: event.target.value || null }).run()}><option value="">Original{presentation?.align === "justify" ? " · justificada" : presentation?.align === "center" ? " · centrada" : ""}</option><option value="left">Izquierda</option><option value="center">Centro</option><option value="right">Derecha</option><option value="justify">Justificada</option></select></div>}
    </div>
    {linkOpen && <div className="space-y-2 border-b p-3"><Label htmlFor={`${generatedId}-link`}>Destino del enlace</Label><Input id={`${generatedId}-link`} value={link} onChange={event => { setLink(event.target.value); setError(""); }} placeholder="https://ejemplo.mx" autoFocus onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); applyLink(); } if (event.key === "Escape") setLinkOpen(false); }} /><div className="flex flex-wrap gap-2"><Button type="button" size="sm" onClick={applyLink}>Aplicar enlace</Button>{state?.link && <Button type="button" size="sm" variant="ghost" onClick={() => { editor.chain().focus().extendMarkRange("link").unsetLink().run(); setLinkOpen(false); }}>Quitar enlace</Button>}<Button type="button" size="sm" variant="ghost" onClick={() => setLinkOpen(false)}>Cancelar</Button></div></div>}
    <div className={presentation ? "cms-text-native" : undefined} style={{ ...presentationStyle(presentation), minHeight: inline ? "3rem" : `${Math.min(18, Math.max(5, rows)) * 1.4}rem` }}><EditorContent editor={editor} /></div>
    <p id={`${generatedId}-help`} className="px-3 pb-3 text-xs text-muted-foreground">Selecciona el texto para darle formato. Las fuentes son las del sitio y el tamaño se adapta a cada pantalla. Guarda los cambios de la página al terminar.</p>
    {error && <p role="alert" className="px-3 pb-3 text-sm text-destructive">{error}</p>}
  </div>;
}

export function TextEditor(props: TextEditorProps) {
  const [editing, setEditing] = useState(false);
  const presentation = props.presentation ?? { font: props.inline ? "serif" : "sans", weight: 400, align: props.inline ? "start" : "justify" } satisfies CmsTextPresentation;
  if (editing) return <ActiveTextEditor {...props} presentation={presentation} />;
  let preview = props.value;
  let previewError = false;
  try { preview = textWithNativeFormatting(props.value, presentation); } catch { previewError = true; }
  return <div className="min-w-0 max-w-full rounded-md border bg-background p-3">
    <Button id={props.id} type="button" size="sm" variant="ghost" className="mb-2" aria-label={`Editar ${props.label || "texto"}`} onClick={() => setEditing(true)}><Pencil aria-hidden="true" />Editar texto</Button>
    {props.value ? <div className="max-h-60 overflow-auto break-words text-sm [overflow-wrap:anywhere] cms-text-native cms-text-native-preview" style={presentationStyle(presentation)}><FormattedText text={preview} /></div> : <p className="text-sm text-muted-foreground">{props.placeholder || "Aún no hay texto. Pulsa Editar texto para escribir."}</p>}
    {previewError && <p role="alert" className="mt-2 text-xs text-destructive">No se pudo mostrar el formato original. El texto completo se conserva para editarlo.</p>}
    <p className="mt-2 text-xs text-muted-foreground">Texto y formato de este apartado. Pulsa Editar texto para ajustar la tipografía, negrita o cursiva.</p>
  </div>;
}
