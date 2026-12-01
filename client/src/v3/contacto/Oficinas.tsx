import { cmsTextLabel } from "@/components/editorial/CmsText";
import { CmsText } from "@/components/editorial/CmsText";
/* «Nuestras oficinas» de la demo v3 (contacto): el mosaico de seis fotos de la oficina, cada una se
   descubre una vez al entrar (shell.js), y al final el mapa que la página ya tenía. Fotos: las del
   sitio (panel → Medios, las mismas de /offices); textos del panel donde existen en 10 idiomas. */
import { useRef } from "react";
import { Link } from "wouter";
import { offices as officesDefaults } from "@shared/cms-defaults.json";
import type { LanguageCode } from "@shared/schema";
import { useCmsMedia, type mediaDefaults } from "@/lib/cmsMedia";
import { useCmsContent } from "@/hooks/useCmsContent";
import { useLanguage } from "@/contexts/LanguageContext";
import { useV3Lang, useV3Module } from "@/v3/shared";
import { type FotoClave, type TextosV3 } from "./textos";
import { useV3Content, v3Template } from "@/v3/useV3Content";

type MediaFoto = keyof typeof mediaDefaults.photos;
type OfficesCms = Record<string, { intro?: string; alt?: Record<string, string> }>;

/* Orden y foto del panel de cada lugar del mosaico. La «biblioteca» de la demo es la foto del librero
   junto a la escalera (oficina-escalera en Medios). alt: la clave del texto alternativo en el panel
   (sección «offices»); si no hay, el de la galería de Medios o el de la demo.
   Junta del 6-11-2026: la foto del área de trabajo (las sillas, con la escultura vista como reflejo en
   el cristal) sale del mosaico: «es chido también, pero mejor es la escultura que está en el centro».
   Su lugar lo toma la sala de juntas y la escultura completa pasa al centro de la última fila. */
const FOTOS: { k: FotoClave; foto: MediaFoto; alt?: string; w: number; h: number; sizes: string }[] = [
  { k: "fachada", foto: "fachada", alt: "fachada", w: 1159, h: 900, sizes: "(min-width: 1416px) 720px, (min-width: 901px) 56vw, 92vw" },
  { k: "vestibulo", foto: "vestibulo", alt: "vestibulo", w: 1536, h: 1024, sizes: "(min-width: 1416px) 510px, (min-width: 901px) 40vw, (min-width: 561px) 46vw, 92vw" },
  { k: "sala", foto: "salaJuntas", w: 1536, h: 1024, sizes: "(min-width: 1416px) 510px, (min-width: 901px) 40vw, (min-width: 561px) 46vw, 92vw" },
  { k: "biblioteca", foto: "escalera", w: 1536, h: 1024, sizes: "(min-width: 1416px) 410px, (min-width: 901px) 32vw, (min-width: 561px) 46vw, 92vw" },
  { k: "escultura", foto: "escultura", alt: "escultura", w: 1024, h: 1536, sizes: "(min-width: 1416px) 410px, (min-width: 901px) 32vw, (min-width: 561px) 46vw, 92vw" },
  { k: "mezanine", foto: "mezanine", w: 1536, h: 1024, sizes: "(min-width: 1416px) 410px, (min-width: 901px) 32vw, 92vw" },
];

/* La entrada de la demo: cada foto se descubre de abajo hacia arriba, en orden, una sola vez. La clase
   sh-js-ofi va en <html>, como en la demo, para que rijan también las reglas del Modo Mario
   (html.rm.sh-js-ofi: solo un fundido). */
function initOficinas(sec: HTMLElement): (() => void) | void {
  if (!("IntersectionObserver" in window)) return;
  const html = document.documentElement;
  const yaEstaba = html.classList.contains("sh-js-ofi");
  html.classList.add("sh-js-ofi");
  const figs = Array.from(sec.querySelectorAll<HTMLElement>(".sh-ofi__f"));
  const io = new IntersectionObserver((es) => {
    es.filter((e) => e.isIntersecting)
      .map((e) => e.target as HTMLElement)
      .sort((a, b) => figs.indexOf(a) - figs.indexOf(b))
      .forEach((f, i) => { f.style.setProperty("--d", `${i * 110}ms`); f.classList.add("is-visto"); io.unobserve(f); });
  }, { rootMargin: "0px 0px -12% 0px", threshold: 0.12 });
  figs.forEach((f) => io.observe(f));
  return () => { io.disconnect(); if (!yaEstaba) html.classList.remove("sh-js-ofi"); };
}

export function Oficinas({
  direccion, mapaUrl, mapaTitulo, showPhotos = true, showMap = true, showOfficeLink = true,
}: {
  /** Líneas de la dirección del sitio (useSiteContact) */
  direccion: string[];
  mapaUrl: string;
  mapaTitulo: string;
  showPhotos?: boolean;
  showMap?: boolean;
  showOfficeLink?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  useV3Module(ref, initOficinas);
  const { language } = useLanguage();
  const { attrs } = useV3Lang();
  const { locale: v3 } = useV3Content();
  const ct = v3.contacto as unknown as TextosV3;
  const media = useCmsMedia();
  const { contactGallery } = useCmsContent("media", { contactGallery: FOTOS.map(f => ({ slot: f.k, photo: f.foto as string, enabled: true })) });
  const offices = useCmsContent("offices", officesDefaults as OfficesCms);
  const officeAlt = (offices[language] ?? offices.en)?.alt ?? {};

  // Entrada: «calle, en ciudad» con los datos del sitio
  const calle = direccion[0] ?? "";
  // La ciudad: el primer tramo de la tercera línea del membrete («San Pedro Garza García, N.L.»)
  const ciudad = (direccion[2] ?? "").split(",")[0].trim();
  const lead = calle && ciudad
    ? typeof ct.oficinasLead === "function" ? ct.oficinasLead(calle, ciudad) : v3Template(ct.oficinasLead, { calle, ciudad })
    : ct.oficinasLeadSinDir;
  const titulo = ct.oficinasH;

  const altDe = (f: (typeof FOTOS)[number]): { alt: string; en?: boolean } => {
    if (f.alt && officeAlt[f.alt]) return { alt: officeAlt[f.alt] };
    const g = media.officeGallery.find((x) => x.photo === f.foto);
    if (g && (language === "es" ? g.altEs : g.alt)) return { alt: language === "es" ? g.altEs : g.alt, en: language !== "es" && language !== "en" };
    const txt = f.k === "mezanine" ? ct.altMezanine : f.k === "sala" ? ct.altSala : ct.altBiblioteca;
    return { alt: txt, en: false };
  };

  if (!showPhotos && !showMap) return null;

  return (
    <section ref={ref} className="sh-oficinas" id="oficinas" aria-labelledby="oficinas-h" data-testid="section-contact-offices">
      <div className="sh-wrap sh-oficinas__cab">
        <h2 id="oficinas-h" className="sh-h2"><CmsText text={titulo} /></h2>
        <div className="ct-ofi-texto">
          <p className="sh-oficinas__lead"><CmsText text={lead} /></p>
          {showOfficeLink && <p className="ct-ofi-mas" {...attrs}>
            <Link href="/offices" data-testid="link-contact-offices"><CmsText text={ct.oficinasMas} allowLinks={false} /></Link>
          </p>}
        </div>
      </div>
      <div className="sh-wrap">
        <div className="sh-ofi" data-ofi>
          {showPhotos && contactGallery.map((item, index) => {
            // The CSS slots keep the approved grid. Reordering references moves photos
            // between those slots, rather than moving a grid-area that stays in place.
            const slot = FOTOS[index];
            const original = FOTOS.find(f => f.k === item.slot);
            if (!slot || !original || item.enabled === false || !(item.photo in media.photos)) return null;
            const f = { ...slot, foto: item.photo as MediaFoto, k: original.k, alt: item.photo };
            const m = media.photos[f.foto];
            const { alt, en } = altDe(f);
            const cap = ct.fotos[f.k];
            return (
              <figure key={item.slot} className={`sh-ofi__f sh-ofi__f--${slot.k}`} data-testid={`contact-photo-${item.slot}`}>
                <div className="sh-ofi__m">
                  <img
                    src={m.url}
                    srcSet={m.smallUrl && m.smallUrl !== m.url ? `${m.smallUrl} 768w, ${m.url} 1536w` : undefined}
                    sizes={f.sizes}
                    alt={cmsTextLabel(alt)}
                    {...(en ? { lang: "en" } : {})}
                    width={f.w}
                    height={f.h}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <figcaption {...attrs}><span className="sh-cap"><CmsText text={cap.cap} /></span> <CmsText text={cap.txt} /></figcaption>
              </figure>
            );
          })}
          {/* El mapa que la página ya tenía (Google Maps, diferido), como última lámina del mosaico */}
          {showMap && <figure className="sh-ofi__f sh-ofi__f--mapa" data-ui="map" data-testid="panel-contact-map">
            <div className="sh-ofi__m">
              <iframe
                src={mapaUrl}
                title={cmsTextLabel(mapaTitulo)}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
                data-testid="iframe-contact-map"
              />
            </div>
            <figcaption>
              <span className="sh-cap" {...attrs}><CmsText text={ct.mapaCap} /></span> {direccion.slice(0, 2).join(", ")}
            </figcaption>
          </figure>}
        </div>
      </div>
    </section>
  );
}
