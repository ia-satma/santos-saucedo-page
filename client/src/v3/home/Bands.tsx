import { isCmsRichText } from "@shared/cmsText";
import { cmsText } from "@/components/editorial/CmsText";
/* Bandas del Inicio v3 (demo aprobada el 5-11-2026, vista #inicio): la firma en una frase con sus
   cifras sobre una línea de cota (sh-intro), las industrias (sh-indi) y la filosofía (sh-filo). Mismas
   clases y estructura que la demo para que demo.css las pinte sin cambios. */
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import type { IndustryGroup } from "@shared/schema";
import { buildIndustryItems } from "@/lib/industryCatalog";
import { SiteLink as Link } from "@/components/home26/SiteLink";
import { linksDefaults } from "@/lib/cmsLightDefaults";
import { useCmsContent } from "@/hooks/useCmsContent";
import { useLanguage } from "@/contexts/LanguageContext";
import { home26 } from "@/components/home26/content";
import { useV3Lang, useV3Module, v3SrcSet, type V3Lang } from "@/v3/shared";
import { keepFirmName } from "@/lib/firmName";
import { homeCopyFor } from "./copy";
import { INDUSTRIAS_TEXTS } from "@/v3/industrias/texts";
import { useFotosDiferidas } from "@/v3/fotosDiferidas";
import { PREVIA_INDUSTRIA } from "@/v3/home/industriasPrevia";
import { initFilo } from "./scripts";
import "./home.css";
import { v3Asset } from "../asset";

const ABOUT_STATS_FALLBACK = {
  es: { stats: [{ value: "16+" }, { value: "120+" }] },
  en: { stats: [{ value: "16+" }, { value: "120+" }] },
  de: { stats: [{ value: "16+" }, { value: "120+" }] },
  zh: { stats: [{ value: "16+" }, { value: "120+" }] },
  ko: { stats: [{ value: "16+" }, { value: "120+" }] },
  ja: { stats: [{ value: "16+" }, { value: "120+" }] },
  ar: { stats: [{ value: "16+" }, { value: "120+" }] },
  ru: { stats: [{ value: "16+" }, { value: "120+" }] },
  fr: { stats: [{ value: "16+" }, { value: "120+" }] },
  it: { stats: [{ value: "16+" }, { value: "120+" }] },
} as const;

const INDUSTRIES_CMS_FALLBACK = Object.fromEntries(
  Object.entries(INDUSTRIAS_TEXTS).map(([key, value]) => [key, { v3: { industrias: value.industrias } }]),
);

export type Tone = "light" | "dark";

/** Envoltura .v3 de cada banda: demo.css se aplica dentro y las piezas del sitio (Empresas extranjeras,
    Monitor Laboral) quedan fuera. data-start / data-end dicen el tono con que la banda empieza y
    termina: home.css marca la unión cuando dos bandas del mismo tono quedan juntas (orden del panel). */
export function Band({ start, end = start, name, children }: { start: Tone; end?: Tone; name: string; children: ReactNode }) {
  const { attrs } = useV3Lang();
  return (
    <div className={`v3 hm-band hm-band--${name}`} data-vista="inicio" data-start={start} data-end={end} {...attrs}>
      {children}
    </div>
  );
}

/** Las dos últimas palabras de un texto del panel quedan juntas (espacio duro): sin viuda al final,
    como la demo escribía «a&nbsp;su&nbsp;personal» y «a&nbsp;juicio». */
const sinViuda = (s: string) => isCmsRichText(s) ? s : s.replace(/\s+(\S+)\s*$/, "\u00a0$1");

/** La firma: su titular y su párrafo, «Conozca la firma» a su lado y las cifras sobre la línea de cota.
    Titular y párrafo del panel (home.firma: title y body[0]); años y ciudades, de las cifras de «La
    firma» (about.stats); el botón y las etiquetas, del panel (home.intro) o de copy.ts.
    Junta del 13-11-2026: el titular se ve («Decisiones laborales con visión empresarial.») y en cada
    cifra va primero la etiqueta y debajo el número (Mario: «primero el subtítulo y después el número»). */
export function IntroBand({ lang, areas, showStats = true }: { lang: V3Lang; areas: number; showStats?: boolean }) {
  const { language } = useLanguage();
  const liveHome = useCmsContent("home", home26) as any;
  const current = liveHome[language] ?? liveHome[lang] ?? liveHome.en;
  const t = current.intro ?? homeCopyFor(language).intro;
  const f = current.firma;
  const links = useCmsContent("links", linksDefaults);
  const about = useCmsContent("about", ABOUT_STATS_FALLBACK);
  const stats = (about[language] ?? about[lang])?.stats;
  const anos = stats?.[0]?.value?.trim() || "16+";
  const ciudades = stats?.[1]?.value?.trim() || "120+";
  const title = f.title;
  const body = f.body;
  return (
    <section className="sh-intro" id="firma-intro" aria-labelledby="intro-h">
      <div className="sh-wrap sh-intro__in">
        <div className="sh-intro__texto">
          <h2 id="intro-h" className="sh-intro__frase">{cmsText(sinViuda(title ?? ""))}</h2>
          {body?.map((paragraph: string, index: number) => paragraph ? <p key={index} className="sh-intro__cuerpo">{cmsText(keepFirmName(sinViuda(paragraph)))}</p> : null)}
        </div>
        <Link className="sh-boton sh-intro__boton" href={links.about}>{cmsText(t.boton, false)}</Link>
        {showStats && <dl className="sh-cifras sh-cifras--etiqueta-arriba">
          <div><dt>{cmsText(t.cifras.anos)}</dt><dd>{cmsText(anos)}</dd></div>
          <div><dt>{cmsText(t.cifras.ciudades)}</dt><dd>{cmsText(ciudades)}</dd></div>
          <div><dt>{cmsText(t.cifras.entidades)}</dt><dd>{cmsText(t.entitiesValue ?? "32")}</dd></div>
          <div><dt>{cmsText(t.cifras.areas)}</dt><dd>{cmsText(areas)}</dd></div>
        </dl>}
      </div>
    </section>
  );
}

/** Industrias que asesoramos: las nueve industrias como franjas apiladas (acordeón). Cada franja es
    una tira de su foto bajo el velo Azul noche; la que se señala (mouse, teclado o toque) se abre,
    muestra la foto y su línea, y lleva a su apartado en «Industrias». Siempre hay una abierta: el
    bloque nunca queda plano. Nombres, líneas y fotos son los de la página «Industrias». */
// showTexts: interruptor «Textos de cada industria en la portada» (layout.pages.industries.blocks.textos); la página Industrias conserva sus textos. Antes compartido
// con la página «Industrias». Apagado por acuerdo con Mario (13-11-2026): quedan nombres y fotos.
export function IndustriasBand({ lang, showTexts = true }: { lang: V3Lang; showTexts?: boolean }) {
  const { language } = useLanguage();
  const liveHome = useCmsContent("home", home26) as any;
  const industriesCms = useCmsContent("industries", INDUSTRIES_CMS_FALLBACK) as any;
  const current = liveHome[language] ?? liveHome[lang] ?? liveHome.en;
  const t = current.industrias ?? homeCopyFor(language).industrias;
  const links = useCmsContent("links", linksDefaults);
  const editorial = industriesCms[language]?.v3?.industrias ?? industriesCms[lang]?.v3?.industrias ?? INDUSTRIAS_TEXTS[lang].industrias;
  const { data: catalog, isError } = useQuery<IndustryGroup[]>({ queryKey: ["/api/industry-groups"] });
  const items = buildIndustryItems(isError ? undefined : catalog, editorial, language);
  const [abierta, setAbierta] = useState(0);
  const [cargadas, setCargadas] = useState<string[]>([]);
  const fotos = useFotosDiferidas();
  const abrir = (index: number) => {
    const id = items[index]?.id;
    if (id) setCargadas((prev) => prev.includes(id) ? prev : [...prev, id]);
    setAbierta(index);
  };
  return (
    <section className="sh-indi" aria-labelledby="ini-ind-h">
      <div className="sh-wrap">
        <div className="sh-indi__cab">
          <h2 id="ini-ind-h" className="sh-h2">{cmsText(t.titulo)}</h2>
          <Link className="sh-boton" href={links.industries}>{cmsText(t.boton, false)}</Link>
        </div>
        <ul className="hm-acord" role="list">
          {items.map((it: any, i: number) => {
            const on = i === Math.min(abierta, Math.max(0, items.length - 1));
            const cargarFoto = fotos && (on || i === 0 || cargadas.includes(it.id));
            const panel = `hm-acord-${it.id}`;
            return (
              <li key={it.id} className={on ? "hm-acord__it is-on" : "hm-acord__it"}
                onPointerEnter={(e) => { if (e.pointerType === "mouse") abrir(i); }}>
                {/* Debajo, la vista previa diminuta de la misma foto (ya viene en el código); encima, la foto
                    real, que entra con un fundido al llegar. La franja abierta pide su foto primero. */}
                <span className="hm-acord__foto" aria-hidden="true"
                  style={{ "--previa": PREVIA_INDUSTRIA[it.id] ? `url("${PREVIA_INDUSTRIA[it.id]}")` : "none", "--previa-pos": it.pos } as CSSProperties}>
                  <img data-no-parallax="" src={cargarFoto ? it.img : undefined} srcSet={cargarFoto ? v3SrcSet(it.img, 2000) : undefined}
                    sizes="(min-width: 1200px) 50vw, (min-width: 768px) 70vw, 640px" alt="" width={it.w} height={it.h} loading="lazy"
                    {...{ fetchpriority: on ? "high" : "low" }} decoding="async" style={{ objectPosition: it.pos }}
                    onLoad={(e) => { e.currentTarget.dataset.lista = ""; }} />
                </span>
                <button type="button" className="hm-acord__cab" aria-expanded={on} aria-controls={panel}
                  onClick={() => abrir(i)} onFocus={() => abrir(i)}>
                  <span className="hm-acord__num" aria-hidden="true">{cmsText(String(i + 1).padStart(2, "0"), false)}</span>
                  <span className="hm-acord__nom">{cmsText(it.nombre, false)}</span>
                  <span className="hm-acord__signo" aria-hidden="true" />
                </button>
                <div className="hm-acord__panel" id={panel} hidden={!on}>
                  {showTexts ? (
                    <>
                      <p className="hm-acord__linea">{cmsText(it.linea)}</p>
                      <ul className="hm-acord__asuntos" role="list">
                        {it.lista.slice(0, 3).map((x: string) => <li key={x}>{cmsText(x)}</li>)}
                      </ul>
                    </>
                  ) : null}
                  <Link className="hm-acord__ir" href={`/industries#in-${it.id}`} tabIndex={on ? 0 : -1}>{cmsText(t.ver, false)}</Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** Filosofía: la turbina de la capacidad de reacción, con la frase de la preparación para juicio.
    Textos del panel (home.creemos): quote = titular, body[0] = párrafo, label = botón. */
export function FilosofiaBand({ lang }: { lang: V3Lang }) {
  const ref = useRef<HTMLElement>(null);
  const { language } = useLanguage();
  const liveHome = useCmsContent("home", home26) as any;
  const current = liveHome[language] ?? liveHome[lang] ?? liveHome.en;
  const c = current.creemos;
  const links = useCmsContent("links", linksDefaults);
  const quote = c.quote;
  const body = c.body;
  const label = c.label;
  const media = current.media ?? {};
  useV3Module(ref, initFilo);
  const fotos = useFotosDiferidas();
  return (
    <section ref={ref} className="sh-filo sobre-azul" aria-labelledby="ini-filo-h">
      <figure className="sh-filo__foto" aria-hidden="true">
        <img data-no-parallax="" src={fotos ? media.filosofia ?? v3Asset("/v3/c-reaccion.webp") : undefined} alt="" width={2400} height={1600} loading="lazy" decoding="async" />
      </figure>
      <div className="sh-wrap sh-filo__in">
        <h2 id="ini-filo-h" className="sh-filo__frase">{cmsText(sinViuda(quote))}</h2>
        {body?.map((paragraph: string, index: number) => paragraph ? <p key={index} className="sh-filo__p">{cmsText(paragraph)}</p> : null)}
        <Link className="sh-boton" href={links.about}>{cmsText(label, false)}</Link>
      </div>
    </section>
  );
}
