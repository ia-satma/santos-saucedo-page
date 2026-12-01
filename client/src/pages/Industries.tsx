import { cmsText as renderCmsText } from "@/components/editorial/CmsText";
// Página «Industrias» (demo v3, aprobada el 5-11-2026): cabecera con Monterrey al atardecer, las cuatro
// industrias (foto fija en escritorio) y, al final, «Nuestros socios». El mapa de la red vive en Socios
// (/team#presencia) desde el 6-11-2026: el cliente lo vio repetido aquí.
// Todos los textos de la página se mantienen en el idioma seleccionado sin
// cambiar la estructura ni las dimensiones del módulo v3.
import Header26 from "@/components/home26/Header26";
import Footer26 from "@/components/home26/Footer26";
import SEOHead from "@/components/SEOHead";
import { useLanguage } from "@/contexts/LanguageContext";
import { industries as industriesDefaults } from "@shared/cms-defaults.json";
import { useCmsContent } from "@/hooks/useCmsContent";
import { layoutDefaults } from "@/lib/cmsLightDefaults";
import { pageVisibility } from "@/lib/pageVisibility";
import { useQuery } from "@tanstack/react-query";
import type { IndustryGroup } from "@shared/schema";
import { V3Main, V3NextPage, V3PageHeader, useV3Lang } from "@/v3/shared";
import { Sectores } from "@/v3/industrias/Sectores";
import { INDUSTRIAS_TEXTS } from "@/v3/industrias/texts";
import type { IndustriasTexts } from "@/v3/industrias/texts";
import { v3Asset } from "@/v3/asset";
import { useV3Content } from "@/v3/useV3Content";

const H1 = "cab-industrias-h";

export default function Industries() {
  const { language } = useLanguage();
  const { lang, attrs } = useV3Lang();
  const { locale: v3 } = useV3Content();
  const selectedLang = language in INDUSTRIAS_TEXTS ? language : lang;
  const base = INDUSTRIAS_TEXTS[selectedLang];
  const layout = useCmsContent("layout", layoutDefaults);
  const pageVisible = pageVisibility(layout, "industries").enabled;
  const industriesCms = useCmsContent("industries", industriesDefaults as typeof industriesDefaults);
  const { data: catalog = [] } = useQuery<IndustryGroup[]>({ queryKey: ["/api/industry-groups"] });
  const cmsText = industriesCms[language] ?? industriesCms.en;
  const editorial = (cmsText.v3 ?? base) as typeof base;
  const publishedCatalog = catalog
    .filter((group) => group.published !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id.localeCompare(b.id));
  const catalogBySlug = new Map(publishedCatalog.map((group) => [group.slug, group]));
  const known = editorial.industrias
    .filter((item) => !catalog.length || catalogBySlug.has(item.id))
    .map((item, index) => {
      const group = catalogBySlug.get(item.id);
      return group
        ? {
            ...item,
            _catalogOrder: group.order ?? index,
            nombre: selectedLang === "es" ? group.nameEs : selectedLang === "en" ? group.name : item.nombre,
            linea: selectedLang === "es" ? group.descriptionEs : selectedLang === "en" ? group.description : item.linea,
            img: group.imageUrl || v3.media?.industries?.items?.[item.id as keyof typeof v3.media.industries.items] || item.img,
          }
        : { ...item, _catalogOrder: index };
    });
  const extra = publishedCatalog
    .filter((group) => !editorial.industrias.some((item) => item.id === group.slug))
    .map((group) => ({
      id: group.slug,
      _catalogOrder: group.order ?? Number.MAX_SAFE_INTEGER,
      img: group.imageUrl || v3.media?.industries?.items?.[group.slug as keyof typeof v3.media.industries.items] || editorial.industrias[0]?.img || "",
      w: 2000,
      h: 1333,
      pos: "50% 50%",
      nombre: selectedLang === "es" ? group.nameEs : group.name,
      linea: selectedLang === "es" ? group.descriptionEs : group.description,
      lista: [selectedLang === "es" ? group.fullDescriptionEs || group.descriptionEs : group.fullDescription || group.description],
    }));
  const industrias = [...known, ...extra]
    .sort((a, b) => (a._catalogOrder ?? 0) - (b._catalogOrder ?? 0))
    .map(({ _catalogOrder: _ignored, ...item }) => item);
  const t = { ...editorial, cab: cmsText.hero ?? editorial.cab, sigue: cmsText.next ?? editorial.sigue, industrias } as unknown as IndustriasTexts;
  const localizedAttrs = { ...attrs, lang: selectedLang };

  if (!pageVisible) return <div data-testid="page-hidden" aria-hidden="true" />;

  return (
    <div className="ss26 min-h-screen" data-testid="page-industries">
      <SEOHead page="industries" language={language} />
      <Header26 localized />
      <V3Main vista="industrias">
        {/* Un solo bloque dentro de <main>: declara lang="en" a quien lee la página en otro idioma */}
        <div {...localizedAttrs}>
          <V3PageHeader
            id={H1}
            img={v3.media?.industries?.hero || v3Asset("/v3/c-atardecer.webp")}
            alt={t.cab.alt}
            imgAttrs={localizedAttrs}
            width={1800}
            height={1350}
            position="50% 64%"
            title={t.cab.title}
            lead={t.cab.lead}
          >
            <p>{renderCmsText(t.cab.text)}</p>
          </V3PageHeader>
          <Sectores t={t} headingId={H1} />
          <V3NextPage href="/team" label={t.sigue.label} title={t.sigue.title} ariaLabel={t.sigue.aria} />
        </div>
      </V3Main>
      <Footer26 localized />
    </div>
  );
}
