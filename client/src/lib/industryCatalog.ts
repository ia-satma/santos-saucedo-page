import type { IndustryGroup } from "../../../shared/schema";
import type { Industria } from "../v3/industrias/texts";

/** The public catalog owns membership, order, ES/EN copy and the selected photograph. */
export function buildIndustryItems(
  catalog: IndustryGroup[] | undefined,
  editorial: Industria[],
  language: string,
  media: Record<string, string> = {},
): Industria[] {
  const copy = new Map(editorial.map(item => [item.id, item]));
  return (catalog ?? [])
    .filter(group => group.published !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id))
    .map(group => {
      const item = copy.get(group.slug);
      const native = language === "es" || language === "en";
      const description = language === "es" ? group.descriptionEs : group.description;
      const fullDescription = language === "es" ? group.fullDescriptionEs : group.fullDescription;
      return {
        id: group.slug,
        img: group.imageUrl || media[group.slug] || item?.img || "",
        w: item?.w ?? 2000,
        h: item?.h ?? 1333,
        pos: item?.pos ?? "50% 50%",
        ...(!native && !item ? { lang: "en" } : {}),
        nombre: native ? (language === "es" ? group.nameEs : group.name) : item?.nombre || group.name,
        linea: native ? description : item?.linea || description,
        // Existing curated translations remain usable; changing a native full description
        // affects known and new industries through the same source.
        lista: !native && item ? item.lista : fullDescription?.trim()
          ? [fullDescription]
          : item?.lista ?? (description ? [description] : []),
      };
    });
}
