import { integrationSchema, consentSchema } from "./siteIntegrations";
import { navigationSchema, formControlsSchema, siteLink } from "./siteControls";
import defaults from "./cms-defaults.json";
import { isCmsFormattingField, isCmsRichText, parseCmsText } from "./cmsText";

export type CmsValue =
  | string
  | number
  | boolean
  | null
  | CmsValue[]
  | { [key: string]: CmsValue };
export type CmsSection = keyof typeof defaults;
export const cmsDefaults = defaults as Record<CmsSection, CmsValue>;
export const cmsSections: {
  key: CmsSection;
  label: string;
  path: string;
  help: string;
}[] = [
  {
    key: "voice",
    label: "Voz corporativa",
    path: "/",
    help: "Voz predeterminada para locuciones e indicaciones editoriales de Santos. La ejecución con IA real requiere el proveedor configurado.",
  },
  {
    key: "integrations",
    label: "Google Analytics, Search Console y medición",
    path: "/",
    help: "Dominio canónico, verificación de Google y proveedores de analítica. Guardar un ID no concede acceso a una cuenta de Google.",
  },
  {
    key: "consent",
    label: "Privacidad y cookies",
    path: "/",
    help: "Categorías, textos, versión y vigencia de las preferencias. Los servicios opcionales esperan consentimiento.",
  },
  {
    key: "navigation",
    label: "Menús y submenús",
    path: "/",
    help: "Crear, editar, ordenar y activar enlaces de cabecera, submenús y pie. Las etiquetas se administran por idioma.",
  },
  {
    key: "links",
    label: "Destinos de enlaces y botones",
    path: "/",
    help: "Destinos de las llamadas a la acción del sitio. Los enlaces de navegación se administran en Menús y submenús.",
  },
  {
    key: "forms",
    label: "Formularios públicos",
    path: "/contact",
    help: "Activar o pausar contacto y suscripción; mensajes cuando no están disponibles. Los envíos llegan a Mensajes y suscripciones.",
  },
  {
    key: "home",
    label: "Inicio — todo el contenido",
    path: "/",
    help: "Una sola sección para editar el Inicio completo. Incluye héroe, firma, filosofía, prácticas, industrias, socios, botones, cifras y medios por idioma.",
  },
  {
    key: "layout",
    label: "Secciones visibles",
    path: "/",
    help: "Mostrar u ocultar secciones de Inicio y elegir cuántas publicaciones mostrar.",
  },
  {
    key: "media",
    label: "Identidad, fotos y video",
    path: "/",
    help: "Logotipos, portada, fotografías y mosaico del equipo. En Galería general de la oficina puede elegir, ordenar y activar fotografías. Sustituya los archivos en Fotografías.",
  },
  {
    key: "chrome",
    label: "Navegación y pie",
    path: "/",
    help: "Nombres de sección, enlaces visibles, orden del menú y textos del pie en cada idioma. Los títulos de página usan el mismo nombre que el menú.",
  },
  {
    key: "heroLabels",
    label: "Etiquetas de encabezados",
    path: "/",
    help: "Contexto breve que aparece sobre los títulos principales. Se mantiene separado del título y del subtítulo para conservar la jerarquía editorial.",
  },
  {
    key: "contactData",
    label: "Datos del despacho",
    path: "/contact",
    help: "Dirección, teléfono y correo compartidos por contacto, oficina y pie; correo de reclutamiento y enlaces externos.",
  },
  {
    key: "about",
    label: "Nuestra firma",
    path: "/about",
    help: "Todo lo que aparece en Nuestra firma: hero, introducción, historia, cifras, principios, prioridad, láminas, oficina, fotografías y enlaces siguientes. Los textos y medios se editan aquí por idioma.",
  },
  {
    key: "officeLabels",
    label: "Nombre de Nuestras Oficinas",
    path: "/offices",
    help: "Un nombre por idioma para la página, el menú, el SEO y los enlaces a la oficina.",
  },
  {
    key: "offices",
    label: "Nuestras Oficinas",
    path: "/offices",
    help: "Introducción, grupos de fotografías, textos alternativos y horario. Las imágenes se cambian en Identidad, fotos y video.",
  },
  {
    key: "practice-names",
    label: "Prácticas — nombres por idioma",
    path: "/practice-groups",
    help: "Nombres para los idiomas adicionales. Español e inglés usan el catálogo de prácticas.",
  },
  {
    key: "practice-short-names",
    label: "Prácticas — nombres cortos",
    path: "/contact",
    help: "Etiquetas cortas para los idiomas adicionales del formulario de contacto.",
  },
  {
    key: "practices",
    label: "Prácticas",
    path: "/practice-groups",
    help: "Todo lo que aparece en Prácticas: título, entradilla, tarjetas, nombres, descripciones, servicios, imágenes, orden y ficha de cada área.",
  },
  {
    key: "theme",
    label: "Colores de marca",
    path: "/",
    help: "Colores del sitio en formato #RRGGBB: navy es el Azul Profundo (franjas y pie), marino el Azul Marino (titulares, botones y enlaces), lime el acento (la S del logo y detalles) y paper el Hueso (fondos claros). Se aplican al guardar.",
  },
  {
    key: "practice-services",
    label: "Prácticas — servicios",
    path: "/practice-groups",
    help: "La lista «Qué hacemos» al inicio de cada ficha de práctica, por idioma. Cada área la confirma.",
  },
  {
    key: "practice-detail",
    label: "Prácticas — etiquetas",
    path: "/practice-groups",
    help: "Textos de interfaz de las fichas de prácticas.",
  },
  {
    key: "team",
    label: "Socios y equipo — introducción",
    path: "/team",
    help: "Etiquetas del equipo. Los perfiles, fotos, visibilidad y orden se editan en Equipo.",
  },
  {
    key: "profile",
    label: "Socios — etiquetas de ficha",
    path: "/team",
    help: "Encabezados de biografía, formación y contacto; los datos de cada persona viven en Equipo.",
  },
  {
    key: "news-intro",
    label: "Monitor — introducción",
    path: "/news",
    help: "Introducción del Monitor en otros idiomas. ES/EN comparten la introducción de Portada.",
  },
  {
    key: "monitor-ui",
    label: "Monitor — filtros y estados",
    path: "/news",
    help: "Etiquetas de categorías, búsqueda y estados. Las publicaciones se editan en Noticias.",
  },
  {
    key: "monitor-subscribe",
    label: "Monitor — suscripción",
    path: "/news",
    help: "Llamada a la suscripción que aparece en el Monitor y sus notas.",
  },
  {
    key: "news-detail",
    label: "Monitor — etiquetas de nota",
    path: "/news",
    help: "Compartir, autoría y navegación de las publicaciones.",
  },
  {
    key: "testimonials",
    label: "Testimonios — textos",
    path: "/testimonios",
    help: "Título, introducción y textos del formulario de invitación. Los testimonios y las invitaciones se administran en Testimonios; el enlace de Google, en Datos del despacho.",
  },
  {
    key: "careers",
    label: "Carreras",
    path: "/careers",
    help: "Textos de reclutamiento. Las vacantes abiertas se administran en su catálogo.",
  },
  {
    key: "interns",
    label: "Pasantías S&S",
    path: "/careers/interns",
    help: "Textos del programa de prácticas profesionales.",
  },
  {
    key: "contact",
    label: "Contacto — textos y formulario",
    path: "/contact",
    help: "Etiquetas, instrucciones y horarios; los datos compartidos se editan en Datos del despacho.",
  },
  {
    key: "newsletter",
    label: "Boletín",
    path: "/newsletter",
    help: "Texto, instrucciones y estados del formulario de suscripción.",
  },
  {
    key: "privacy",
    label: "Aviso de privacidad",
    path: "/privacy-policy",
    help: "Texto legal por idioma. Requiere revisión humana; guardar lo actualiza en el sitio.",
  },
  {
    key: "terms",
    label: "Términos de uso",
    path: "/terms",
    help: "Texto legal por idioma. Requiere revisión humana; guardar lo actualiza en el sitio.",
  },
  {
    key: "seo",
    label: "SEO por página",
    path: "/",
    help: "Títulos y descripciones por idioma. Las notas y fichas conservan sus metadatos propios.",
  },
  {
    key: "industries",
    label: "Industrias — introducción",
    path: "/industry-groups",
    help: "Textos del listado de industrias.",
  },
  {
    key: "v3",
    label: "Nuestra firma — láminas visuales",
    path: "/",
    help: "Láminas visuales de Nuestra firma y Prácticas. Capacidad de reacción, siempre hacia adelante, textos, dibujos, medios y accesibilidad.",
  },
  {
    key: "industry-detail",
    label: "Industrias — etiquetas",
    path: "/industry-groups",
    help: "Etiquetas de las fichas de industrias.",
  },
  {
    key: "contact-consent",
    label: "Contacto — consentimiento",
    path: "/contact",
    help: "Texto público por idioma. Mantenga el contenido legal revisado antes de guardarlo.",
  },
  {
    key: "contact-feedback",
    label: "Contacto — respuestas",
    path: "/contact",
    help: "Texto público por idioma. Mantenga el contenido legal revisado antes de guardarlo.",
  },
  {
    key: "privacy-contact",
    label: "Privacidad — instrucciones",
    path: "/privacy-policy",
    help: "Texto público por idioma. Mantenga el contenido legal revisado antes de guardarlo.",
  },
  {
    key: "terms-contact",
    label: "Términos — instrucciones",
    path: "/terms",
    help: "Texto público por idioma. Mantenga el contenido legal revisado antes de guardarlo.",
  },
  {
    key: "not-found",
    label: "Página no encontrada",
    path: "/pagina-no-encontrada",
    help: "Textos de la página 404.",
  },
];

const blockedKeys = new Set(["__proto__", "prototype", "constructor"]);
export function isCmsSection(value: string): value is CmsSection {
  return Object.prototype.hasOwnProperty.call(cmsDefaults, value);
}

// Clone and merge only declared fields. Missing new fields retain the approved fallback.
export function mergeCms<T>(base: T, override: unknown): T {
  if (override === undefined) return base;
  if (Array.isArray(base)) {
    if (!Array.isArray(override)) return base;
    if (!base.length) return structuredClone(override) as T;
    return override.map((value, i) => mergeCms(base[i] ?? base[0], value)) as T;
  }
  if (base !== null && typeof base === "object") {
    if (!override || typeof override !== "object" || Array.isArray(override))
      return base;
    const out = { ...base } as Record<string, unknown>;
    for (const key of Object.keys(out)) {
      if (
        !blockedKeys.has(key) &&
        Object.prototype.hasOwnProperty.call(override, key)
      ) {
        out[key] = mergeCms(
          out[key],
          (override as Record<string, unknown>)[key],
        );
      }
    }
    return out as T;
  }
  return typeof base === typeof override ? (override as T) : base;
}

export function validateCmsValue(
  section: CmsSection,
  value: unknown,
): string[] {
  const formattingErrors: string[] = [];
  const pending: { item: unknown; path: string[] }[] = [{ item: value, path: [] }];
  let visited = 0;
  while (pending.length && formattingErrors.length <= 20) {
    const { item, path } = pending.pop()!;
    if (++visited > 100_000 || path.length > 30) { formattingErrors.push("El contenido supera la estructura permitida."); break; }
    if (typeof item === "string" && isCmsRichText(item)) {
      if (!isCmsFormattingField(section, path)) formattingErrors.push(`${path.join(".")}: este campo requiere texto sin formato.`);
      else try { parseCmsText(item); } catch { formattingErrors.push(`${path.join(".")}: formato de texto no permitido.`); }
    } else if (Array.isArray(item)) item.forEach((child, index) => pending.push({ item: child, path: [...path, String(index)] }));
    else if (item && typeof item === "object") for (const [key, child] of Object.entries(item)) pending.push({ item: child, path: [...path, key] });
  }
  const specialized =
    section === "integrations"
      ? integrationSchema
      : section === "consent"
        ? consentSchema
        : section === "navigation"
          ? navigationSchema
          : section === "forms"
            ? formControlsSchema
            : undefined;
  if (specialized) {
    const result = specialized.safeParse(value);
    return result.success
      ? formattingErrors
      : [...formattingErrors, ...result.error.issues.map((e) => `${e.path.join(".")}: ${e.message}`)];
  }
  const errors: string[] = formattingErrors;
  if (section === "media" && value && typeof value === "object") {
    const media = value as Record<string, unknown>;
    const gallery = media.contactGallery;
    const slots = ["fachada", "vestibulo", "sala", "biblioteca", "escultura", "mezanine"];
    if (!Array.isArray(gallery) || gallery.length !== slots.length || new Set(gallery.map(item => item?.slot)).size !== slots.length || gallery.some(item => !slots.includes(item?.slot))) errors.push("contactGallery: conserve las seis posiciones del mosaico de Contacto.");
    for (const name of ["officeGallery", "contactGallery"]) {
      const photos = media.photos;
      if (Array.isArray(media[name])) (media[name] as Record<string, unknown>[]).forEach((item, index) => {
        if (!photos || typeof photos !== "object" || !Object.hasOwn(photos, String(item?.photo))) errors.push(`${name}.${index}.photo: elija una fotografía del catálogo.`);
      });
    }
  }
  if (section === "theme" && value && typeof value === "object") {
    for (const [key, color] of Object.entries(value as Record<string, unknown>))
      if (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color))
        errors.push(`${key}: debe ser un color #RRGGBB.`);
  }
  function check(template: CmsValue, item: unknown, parts: string[]) {
    if (errors.length > 20) return;
    const label = parts.join(".");
    if (Array.isArray(template)) {
      if (!Array.isArray(item)) {
        errors.push(`${label}: debe ser una lista.`);
        return;
      }
      // Navigation maps to fixed routes, so the slots stay fixed; order is an explicit field.
      const fixed = ["nav", "place"].includes(parts.at(-1) ?? "") || (section === "v3" && parts.includes("laminasVivas"));
      if (item.length > 100 || (fixed && item.length !== template.length))
        errors.push(`${label}: cantidad de elementos inválida.`);
      for (let i = 0; i < item.length; i++) {
        if (template[i] === undefined && template[0] === undefined) {
          errors.push(`${label}: esta lista se administra en su catálogo.`);
          break;
        }
        if (section === "media" && parts.at(-1) === "teamMosaic" && item[i] && typeof item[i] === "object" && !Array.isArray(item[i])) {
          const photo = item[i] as Record<string, unknown>;
          for (const key of Object.keys(photo)) if (!["id", "mediaPath", "url", "src", "enabled", "order", "altByLanguage", "focalPoint"].includes(key)) errors.push(`${label}.${i}.${key}: campo no permitido.`);
          if (typeof photo.id !== "string" || !photo.id) errors.push(`${label}.${i}.id: identificador requerido.`);
          const mediaPath = photo.mediaPath ?? photo.url ?? photo.src;
          if (typeof mediaPath !== "string" || !/^(\/(?!\/)|https:\/\/)/i.test(mediaPath) || /[<>"'\\\s\u0000-\u001f]/.test(mediaPath)) errors.push(`${label}.${i}.mediaPath: use una ruta del sitio o una URL HTTPS.`);
          if (typeof photo.enabled !== "boolean") errors.push(`${label}.${i}.enabled: debe ser booleano.`);
          if (typeof photo.order !== "number" || !Number.isFinite(photo.order) || photo.order < 0 || photo.order > 10000) errors.push(`${label}.${i}.order: número fuera de rango.`);
          if (photo.altByLanguage !== undefined) {
            if (!photo.altByLanguage || typeof photo.altByLanguage !== "object" || Array.isArray(photo.altByLanguage)) errors.push(`${label}.${i}.altByLanguage: objeto inválido.`);
            else for (const [language, alt] of Object.entries(photo.altByLanguage as Record<string, unknown>)) if (!/^(es|en|de|zh|ko|ja|ar|ru|fr|it)$/.test(language) || typeof alt !== "string" || alt.length > 1000) errors.push(`${label}.${i}.altByLanguage.${language}: texto inválido.`);
          }
          if (photo.focalPoint !== undefined) {
            const focal = photo.focalPoint;
            if (!focal || typeof focal !== "object" || Array.isArray(focal)) errors.push(`${label}.${i}.focalPoint: objeto inválido.`);
            else for (const axis of ["x", "y"]) { const point = (focal as Record<string, unknown>)[axis]; if (typeof point !== "number" || !Number.isFinite(point) || point < 0 || point > 100) errors.push(`${label}.${i}.focalPoint.${axis}: debe estar entre 0 y 100.`); }
          }
          continue;
        }
        check(template[i] ?? template[0], item[i], [...parts, String(i)]);
      }
      return;
    }
    if (template !== null && typeof template === "object") {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        errors.push(`${label}: objeto inválido.`);
        return;
      }
      for (const key of Object.keys(item)) {
        if (
          blockedKeys.has(key) ||
          !Object.prototype.hasOwnProperty.call(template, key)
        )
          errors.push(`${label}.${key}: campo no permitido.`);
      }
      for (const key of Object.keys(template))
        check(template[key], (item as Record<string, unknown>)[key], [
          ...parts,
          key,
        ]);
      return;
    }
    if (typeof template !== typeof item || item === null) {
      errors.push(`${label}: tipo de valor inválido.`);
      return;
    }
    if (
      typeof item === "number" &&
      (!Number.isFinite(item) || item < 0 || item > 10000)
    )
      errors.push(`${label}: número fuera de rango.`);
    if (typeof item !== "string") return;
    if (
      item.length > 60000 ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(item)
    )
      errors.push(`${label}: texto inválido o demasiado largo.`);
    const field = parts.at(-1) ?? "";
    if (["id", "slug", "path", "noindex"].includes(field) && item !== template)
      errors.push(`${label}: identificador de ruta reservado.`);
    if (field === "href" && section === "chrome" && item !== template)
      errors.push(`${label}: el destino del menú está vinculado a su página.`);
    const isMedia =
      (section === "about" && field === "forwardImage") ||
      (section === "v3" && parts.includes("media") && !/^(alt|pos|w|h|width|height|caption|id|slug)$/i.test(field)) ||
      (section === "media" &&
      (field.toLowerCase().includes("url") ||
        [
          "poster",
          "videoDesktop",
          "videoMobile",
          "logoLight",
          "logoDark",
          "favicon",
        ].includes(field) ||
        parts.includes("teamMosaic")));
    const isLink = /(?:url|href)$/i.test(field);
    if ((isMedia || isLink) && item && !/^(\/(?!\/)|https:\/\/)/i.test(item))
      errors.push(`${label}: use una ruta del sitio o una URL HTTPS.`);
    if (
      (isMedia || isLink || section === "links") &&
      item &&
      !siteLink.safeParse(item).success
    )
      errors.push(`${label}: dirección inválida.`);
    if ((isMedia || isLink) && /[<>"'\\\s\u0000-\u001f]/.test(item))
      errors.push(`${label}: dirección inválida.`);
    if (
      ((section === "contactData" && /email$/i.test(field)) ||
        (section === "contact" && field === "email") ||
        /^(applyEmail|applicationEmail)$/.test(field)) &&
      item &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item)
    )
      errors.push(`${label}: correo inválido.`);
  }
  check(cmsDefaults[section], value, []);
  if (
    section === "voice" &&
    ![
      "alloy",
      "ash",
      "ballad",
      "coral",
      "echo",
      "fable",
      "onyx",
      "nova",
      "sage",
      "shimmer",
      "verse",
    ].includes((value as any)?.ttsVoice)
  )
    errors.push("Voz no admitida.");
  if (section === "layout") {
    const order = (value as { homeOrder?: unknown })?.homeOrder;
    const expected = [
      "firma",
      "creemos",
      "practicas",
      "extranjeras",
      "socios",
      "monitor",
    ];
    if (
      !Array.isArray(order) ||
      ![expected.length, expected.length + 1].includes(order.length) ||
      new Set(order).size !== order.length ||
      expected.some(key => !order.includes(key)) ||
      order.some((key) => !expected.includes(key) && key !== "industrias")
    )
      errors.push("El orden de Inicio debe incluir cada sección una sola vez.");
    const limit = (value as { monitorLimit?: unknown })?.monitorLimit;
    if (!Number.isInteger(limit) || Number(limit) < 1 || Number(limit) > 30)
      errors.push("El Monitor admite entre 1 y 30 publicaciones.");
    const pages = (value as { pages?: unknown })?.pages;
    if (!pages || typeof pages !== "object" || Array.isArray(pages)) {
      errors.push("La visibilidad de páginas debe ser un objeto.");
    } else {
      for (const [page, state] of Object.entries(pages as Record<string, unknown>)) {
        if (!state || typeof state !== "object" || Array.isArray(state)) {
          errors.push(`pages.${page}: configuración inválida.`);
          continue;
        }
        const record = state as Record<string, unknown>;
        if (typeof record.enabled !== "boolean") errors.push(`pages.${page}.enabled: debe ser booleano.`);
        if (!record.blocks || typeof record.blocks !== "object" || Array.isArray(record.blocks)) {
          errors.push(`pages.${page}.blocks: debe ser un objeto.`);
          continue;
        }
        for (const [block, enabled] of Object.entries(record.blocks as Record<string, unknown>)) {
          if (typeof enabled !== "boolean") errors.push(`pages.${page}.blocks.${block}: debe ser booleano.`);
        }
      }
    }
  }
  if (JSON.stringify(value).length > 900000)
    errors.push("La sección excede el tamaño admitido.");
  return errors;
}
