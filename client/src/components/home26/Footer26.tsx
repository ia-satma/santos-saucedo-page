import { siteLink } from "@shared/siteControls";
import { cmsText, cmsTextLabel } from "@/components/editorial/CmsText";
import { useSiteNavigation } from "./useSiteNavigation";
import { useCmsMedia } from "@/lib/cmsMedia";
import { SiteLink as Link } from "./SiteLink";
import { Settings } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";
import { SUPPORTED_LANGUAGES } from "@shared/constants";
import logoBlancoLima from "@assets/ss26/logo-blanco-lima.svg";
import { useOfficeLabel } from "@/lib/officeLabel";
import { useChrome26 } from "./chrome26";
import { useSiteContact } from "./useSiteContact";
import { PaletteSwitcher, palettesEnabled } from "./PaletteSwitcher";
import { useState } from "react";
import PieMarca from "@/v3/marca/PieMarca";

// Filas compactas en escritorio; se conserva un área táctil amplia en móvil.
const linkCls = "inline-flex min-h-11 items-center md:min-h-7 text-start text-[17px] transition-colors";
// Encabezados de columna: etiqueta en blanco tenue sobre Azul Profundo (la lima no va en texto)
const headCls = "ss-label text-white/75";
// Listas de enlaces: a 320 px cada columna mide ~128 px y una sola palabra larga
// (Nutzungsbedingungen, конфиденциальности) se salía; primero el guion del idioma, y si no
// hay, el corte donde haga falta.
const listCls = "mt-3 hyphens-auto [overflow-wrap:anywhere]";

// Vuelve a abrir el aviso de cookies como diálogo modal (CookieBanner escucha este evento).
function openCookiePreferences() {
  window.dispatchEvent(new Event("ss:open-cookie-preferences"));
}

interface Footer26Props {
  /** Páginas internas: interfaz en los 10 idiomas. Sin él (portada) solo ES/EN, como su contenido */
  localized?: boolean;
}

export default function Footer26({ localized = false }: Footer26Props) {
  const media = useCmsMedia();
  const officeNameFor = useOfficeLabel();
  const { language, activeLanguages, setLanguage } = useLanguage();
  const { code, t: chrome, base } = useChrome26(localized);
  // Idioma real (no el de la interfaz, que en la portada cae a EN): con alemán, francés, etc.
  // ni Español ni English quedan marcados; se añade el idioma activo como tercer botón.
  const activeOther = language !== "es" && language !== "en" ? SUPPORTED_LANGUAGES.find((l) => l.code === language) : undefined;
  const t = chrome.footer;
  // Columna Firma: el menú y, después de Nuestra firma (§ 01), la página de la oficina
  const navigation = useSiteNavigation(code,chrome);
  const items = navigation.footerItems;
  const year = new Date().getFullYear();
  // Selector de paletas: ya no a la vista de todos (la paleta v3 está aprobada); solo con ?paletas=1
  const [paletas] = useState(palettesEnabled);

  // Misma consulta que el pie anterior; lo estático de content.ts (ES/EN) queda como respaldo.
  const { address, phone, phoneHref, email } = useSiteContact(base);

  if (!navigation.footer.enabled) return null;
  return (
    <footer
      id="footer"
      {...chrome.attrs}
      className="ss26 relative isolate border-t border-white/[.14] bg-ss-navy text-white"
      data-testid="footer"
    >
      {/* Filete superior de 1 px (blanco al 14 %, border-t): separa el pie de un bloque Azul
          Profundo que lo preceda, como el 404; junto a un cuerpo blanco apenas se nota. */}
      {/* La § oficial, entera y tenue, sube y se asienta al llegar al pie (demo v3, módulo marca):
          capa decorativa debajo del contenido, que va en relative z-[1] */}
      <PieMarca />
      {/* Cierre (equipo gráfico): el logotipo funciona como una firma compacta del pie; se abre de
          abajo hacia arriba al llegar */}
      <div className="ss-container relative z-[1] pt-8 lg:pt-12">
        <img
          src={media.brand.logoLight}
          alt={cmsTextLabel(media.brand.name)}
          data-curtain=""
          className="block h-auto w-full max-w-[360px]"
          width={2400}
          height={393}
        />
      </div>
      <div className="ss-container relative z-[1] grid grid-cols-2 gap-x-6 gap-y-7 py-8 md:grid-cols-3 lg:grid-cols-12 lg:pb-7 lg:pt-10">
        <div className="col-span-2 md:col-span-3 lg:col-span-4" aria-hidden="true">
          <span data-trazo="" className="block h-px w-24 bg-white/40" />
        </div>

        {navigation.footer.officeEnabled&&<address className="col-span-2 not-italic md:col-span-1 lg:col-span-3" data-testid="text-footer-address">
          <p className={headCls}>{cmsText(t.office)}</p>
          <p className="mt-3 text-[17px] leading-[1.45] text-white/80">
            {/* bdi: en árabe (RTL) el punto final de "N.L." no salta al principio de la línea */}
            {address.map((line, i) => (
              <span key={i} className="block">
                <bdi>{cmsText(line)}</bdi>
              </span>
            ))}
          </p>
          {/* Teléfono y correo siempre de izquierda a derecha: en árabe los grupos de cifras se invertían */}
          <div className="mt-2 flex flex-col items-start">
            <a href={phoneHref} dir="ltr" className={`${linkCls} ss-num text-white`} data-testid="link-footer-phone">
              <span className="ss-link">{cmsText(phone, false)}</span>
            </a>
            {/* Si no cabe, el correo se corta antes de la @ (nunca a media palabra) */}
            <a href={`mailto:${email}`} dir="ltr" className={`${linkCls} text-white`} data-testid="link-footer-email">
              <span className="ss-link">{email.includes("@") ? <>{cmsText(email.slice(0, email.indexOf("@")), false)}<wbr />{cmsText(email.slice(email.indexOf("@")), false)}</> : email}</span>
            </a>
          </div>
        </address>}

        {navigation.footer.linksEnabled&&<nav aria-labelledby="ss26-footer-firm" className="lg:col-span-2">
          <p id="ss26-footer-firm" className={headCls}>
            {cmsText(t.firm)}
          </p>
          <ul className={listCls}>
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={`${linkCls} text-white/80 hover:text-white`}>
                  <span className="ss-link">{cmsText(item.label, false)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>}

        <div className="flex flex-col gap-5 lg:col-span-3">
          {navigation.footer.legalEnabled&&<nav aria-labelledby="ss26-footer-legal">
            <p id="ss26-footer-legal" className={headCls}>
              {cmsText(t.legal)}
            </p>
            <ul className={listCls}>
              {navigation.legalItems.map(item=><li key={item.id}><Link href={item.href} className={`${linkCls} text-white/80 hover:text-white`} data-testid={`link-${item.id}`}><span className="ss-link">{cmsText(item.label, false)}</span></Link></li>)}
              <li>
                <button
                  type="button"
                  onClick={openCookiePreferences}
                  className={`${linkCls} group text-white/80 hover:text-white`}
                  data-testid="button-cookies"
                >
                  <span className="ss-link group-hover:[background-size:100%_1px] group-focus-visible:[background-size:100%_1px]">{cmsText(t.cookies, false)}</span>
                </button>
              </li>
            </ul>
          </nav>}

          {/* Paletas de color para comparar: solo en el navegador que abrió el sitio con ?paletas=1 */}
          {paletas && <div>
            <p className={headCls}>Color</p>
            <div className="mt-2">
              <PaletteSwitcher placement="footer" />
            </div>
          </div>}

          {navigation.footer.languagesEnabled&&<div role="group" aria-labelledby="ss26-footer-lang">
            <p id="ss26-footer-lang" className={headCls}>
              {cmsText(chrome.langs.label)}
            </p>
            <div className="mt-2 flex flex-wrap gap-x-5">
              {(["es", "en"] as const).filter(code => activeLanguages.includes(code)).map((code) => (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  onClick={() => setLanguage(code)}
                  aria-pressed={language === code}
                  className={`${linkCls} ${language === code ? "text-white" : "text-white/60 hover:text-white"}`}
                >
                  {cmsText(code === "es" ? "Español" : "English", false)}
                </button>
              ))}
              {activeOther && (
                <button
                  type="button"
                  lang={activeOther.code}
                  aria-pressed="true"
                  className={`${linkCls} text-white`}
                >
                  <span dir={activeOther.code === "ar" ? "rtl" : undefined}>{cmsText(activeOther.nameNative, false)}</span>
                </button>
              )}
            </div>
          </div>}
        </div>
      </div>

      <div className="ss-container relative z-[1]">
        <div className="flex flex-col gap-3 border-t border-white/15 py-5 text-[15px] leading-relaxed text-white/75 md:flex-row md:items-center md:justify-between md:gap-10">
          <p>{cmsText(t.disclaimer)}</p>
          <div className="flex shrink-0 items-center gap-3">
            <p className="ss-num" data-testid="text-copyright">
              © {cmsText(year)} {cmsText(t.rights)}
            </p>
            {siteLink.safeParse(t.creditUrl).success && t.creditLabel && <a
              href={t.creditUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-white/60 transition-colors hover:text-white"
              data-testid="link-satma"
            >
              {cmsText(t.creditLabel, false)}
            </a>}
            {/* Acceso discreto al panel del despacho, como en el pie anterior: solo icono, tenue */}
            {navigation.footer.adminEnabled&&<Link
              href="/admin/login"
              className="inline-flex h-6 w-6 items-center justify-center text-white/30 transition-colors hover:text-white/70"
              data-testid="link-admin"
              aria-label={cmsTextLabel(t.adminLabel || "CMS")}
            >
              <Settings aria-hidden="true" className="h-3 w-3" />
            </Link>}
          </div>
        </div>
      </div>
    </footer>
  );
}
