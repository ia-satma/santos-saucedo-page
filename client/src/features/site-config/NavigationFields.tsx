import { Input } from "@/components/ui/input";
import { TextEditor } from "@/features/admin/TextEditor";
import { cmsPlainText } from "@shared/cmsText";
import { getCmsTextPresentation } from "@shared/cmsTextPresentation";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SUPPORTED_LANGUAGES } from "@shared/constants";
import type { SiteNavigation, NavigationEntry } from "@shared/siteControls";

const captions: Record<string, string> = {
  enabled: "Mostrar bloque",
  searchEnabled: "Mostrar buscador",
  phoneEnabled: "Mostrar teléfono",
  languageEnabled: "Mostrar selector de idiomas",
  officeEnabled: "Mostrar dirección y contacto",
  linksEnabled: "Mostrar enlaces del despacho",
  legalEnabled: "Mostrar enlaces legales y cookies",
  languagesEnabled: "Mostrar idiomas",
  adminEnabled: "Mostrar acceso al CMS",
};
const newEntry = (): NavigationEntry => ({
  id: crypto.randomUUID(),
  href: "/contact",
  // Todas las lenguas, vacías salvo es/en: si faltara una, el sitio heredaría la etiqueta del enlace
  // predeterminado en la misma posición; vacía, cae al inglés
  labels: { ...Object.fromEntries(SUPPORTED_LANGUAGES.map((l) => [l.code, ""])), es: "Nuevo enlace", en: "New link" },
  visible: false,
  order: 0,
});
function Entries({
  items: stored,
  onChange,
  children = false,
  path = ["items"],
}: {
  items: SiteNavigation["items"] | NavigationEntry[];
  onChange: (items: any[]) => void;
  children?: boolean;
  path?: (string | number)[];
}) {
  // En el orden en que el sitio los muestra (campo order), no en el de la lista guardada: un enlace
  // añadido al final con un orden intermedio (p. ej. «Industrias») aparece y se mueve en su lugar real
  const items = [...stored].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const change = (i: number, next: NavigationEntry) =>
    onChange(items.map((old, j) => (i === j ? next : old)));
  const move = (i: number, delta: number) => {
    const next = [...items];
    [next[i], next[i + delta]] = [next[i + delta], next[i]];
    onChange(next.map((v, order) => ({ ...v, order })));
  };
  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <fieldset key={item.id} className="border p-4 space-y-4">
          <legend className="px-2 font-medium">
            {cmsPlainText(item.labels.es || item.labels.en || "Enlace")}
          </legend>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-3">
              <Switch
                checked={item.visible}
                onCheckedChange={(visible) => change(i, { ...item, visible })}
              />
              Visible en menú
            </label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={i === 0}
              onClick={() => move(i, -1)}
            >
              Subir
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={i === items.length - 1}
              onClick={() => move(i, 1)}
            >
              Bajar
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(items.filter((_, j) => j !== i))}
            >
              Quitar enlace
            </Button>
          </div>
          <label className="block space-y-2">
            <span>Destino: ruta del sitio o URL HTTPS</span>
            <Input
              value={item.href}
              onChange={(e) => change(i, { ...item, href: e.target.value })}
            />
          </label>
          <details>
            <summary className="cursor-pointer py-2">
              Etiquetas por idioma
            </summary>
            <div className="grid gap-4 sm:grid-cols-2 pt-3">
              {SUPPORTED_LANGUAGES.map((l) => (
                <div key={l.code} className="space-y-2">
                  <span>{l.nameNative}</span>
                  <TextEditor
                    label={`Etiqueta del enlace en ${l.nameNative}`}
                    presentation={getCmsTextPresentation("navigation", [...path, i, "labels", l.code])}
                    inline
                    value={item.labels[l.code] || ""}
                    placeholder="Usa español o inglés si queda vacío"
                    onChange={(value) =>
                      change(i, {
                        ...item,
                        labels: { ...item.labels, [l.code]: value },
                      })
                    }
                  />
                </div>
              ))}
            </div>
          </details>
          {children && "children" in item && (
            <details open>
              <summary className="cursor-pointer py-2">
                Submenús (
                {(item as SiteNavigation["items"][number]).children.length})
              </summary>
              <Entries
                items={(item as SiteNavigation["items"][number]).children}
                path={[...path, i, "children"]}
                onChange={(next) =>
                  change(i, {
                    ...item,
                    children: next,
                  } as SiteNavigation["items"][number])
                }
              />
            </details>
          )}
        </fieldset>
      ))}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          onChange([
            ...items,
            {
              ...newEntry(),
              order: items.reduce((max, v) => Math.max(max, (v.order ?? 0) + 1), items.length),
              ...(children ? { children: [] } : {}),
            },
          ])
        }
      >
        Añadir {children ? "enlace principal" : "enlace"}
      </Button>
    </div>
  );
}
export function NavigationFields({
  value,
  onChange,
}: {
  value: SiteNavigation;
  onChange: (value: SiteNavigation) => void;
}) {
  return (
    <div className="space-y-9">
      <p className="text-muted-foreground">
        Los enlaces nuevos comienzan desactivados. Edite sus etiquetas y destino
        y actívelos cuando estén listos. Los submenús se muestran al abrir su
        desplegable.
      </p>
      {(["header", "footer"] as const).map((key) => (
        <fieldset key={key} className="space-y-4">
          <legend className="text-xl font-semibold mb-4">
            {key === "header" ? "Cabecera" : "Pie de página"}
          </legend>
          {Object.entries(value[key]).map(([k, checked]) => (
            <label key={k} className="flex items-center justify-between gap-4">
              <span>{captions[k] || k}</span>
              <Switch
                checked={checked}
                onCheckedChange={(next) =>
                  onChange({ ...value, [key]: { ...value[key], [k]: next } })
                }
              />
            </label>
          ))}
        </fieldset>
      ))}
      <section className="space-y-5">
        <h3 className="text-xl font-semibold">Menú principal y submenús</h3>
        <Entries
          items={value.items}
          children
          onChange={(items) => onChange({ ...value, items })}
        />
      </section>
      <section className="space-y-5">
        <h3 className="text-xl font-semibold">Enlaces del pie</h3>
        <Entries
          items={value.footerItems}
          path={["footerItems"]}
          onChange={(footerItems) => onChange({ ...value, footerItems })}
        />
      </section>
      <section className="space-y-5">
        <h3 className="text-xl font-semibold">Enlaces legales del pie</h3>
        <Entries
          items={value.legalItems}
          path={["legalItems"]}
          onChange={(legalItems) => onChange({ ...value, legalItems })}
        />
      </section>
    </div>
  );
}
