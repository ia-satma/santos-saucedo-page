# Cobertura del frontend en el CMS — 1 de diciembre de 2026

> Evidencia de la auditoría original. El [cierre y contexto del 7 de diciembre](CONTEXTO_ACTUAL_2026-12-07.md) registra la revisión posterior, las correcciones y la publicación vigente.

Se recorrieron las rutas públicas activas de `App.tsx`, sus fichas, aliases, componentes y fuentes de datos. Se conservaron el diseño, las animaciones, el CMS actual y sus catálogos. No se reintrodujo Puck.

## Resultado de la revisión

La revisión detectó fuentes que el frontend ignoraba por usar un fallback incompleto, campos no incluidos en el editor de página, fotografías fijas, controles de visibilidad sin consumidor y textos enriquecidos mostrados como código. Las conexiones corregidas se detallan abajo.

La batería integrada con Express detectó además una redirección incorrecta de `/es/careers/interns` hacia una ruta inexistente. Los aliases del servidor ahora se registran desde el más específico al más general. La regresión comprueba la subpágina, la ruta principal y la conservación de parámetros.

Los formularios de página ahora muestran las ramas que consume esa página. Las fuentes compartidas conservan una sola escritura y sus controles se presentan con nombres humanos. Los campos antiguos que no tienen consumidor activo quedan fuera de la edición principal. La navegación principal y el pie permiten etiquetas distintas; los títulos y CTA derivados del menú usan la etiqueta de su ruta, sin depender de la posición del enlace.

## Portada, Nuestra firma y elementos compartidos


| Ruta / bloque | Fuente editable | Consumidor | Dónde se edita / prueba |
|---|---|---|---|
| / Inicio, Hero | home.<idioma>.hero, media.hero, media.brand, chrome.<idioma>.heroVideo | v3/marca/Telon.tsx | Portada → Hero / Medios / Etiquetas; prueba de idioma DE y fuente CMS real de contenido |
| / Firma | home.<idioma>.firma.title/body, home.<idioma>.intro.boton, links.about | v3/home/Bands.tsx IntroBand | Portada → Nuestra firma; todos los párrafos y formato rico |
| / Cifras | about.<idioma>.stats[0..1].value; home.<idioma>.intro.cifras / entitiesValue; catálogo público de prácticas | IntroBand | Portada → Cifras + enlace a Nuestra firma → Cifras; valores y conteo API |
| / Filosofía | home.<idioma>.creemos.quote/body/label, home.<idioma>.media.filosofia, links.about | FilosofiaBand | Portada → Filosofía; todos los párrafos, imagen con Biblioteca y formato |
| / Prácticas | home.<idioma>.practicas.title/entrada/ver; catálogo practice-groups | PracticasBaker + usePracticeItems | Portada → Prácticas enlaza al editor de catálogo sin copias editables falsas |
| / Industrias | home.<idioma>.industrias; catálogo industry-groups; industries.<idioma>.v3.industrias como traducción/medio de respaldo | IndustriasBand + buildIndustryItems | Portada → Industrias + catálogo; alta nueva, orden, imagen y published=false |
| / Empresas extranjeras | home.<idioma>.extranjeras, media.photos.salaJuntas; navigation etiqueta de Prácticas; links.practices | Extranjeras26 | Portada → Empresas extranjeras / Medios; contenido del idioma real |
| / Socios | home.<idioma>.socios.title/boton; team catálogo; links.team | SociosBand | Portada → Socios + catálogo; showOnHome y orden del catálogo |
| / Monitor | home.<idioma>.monitor; news catálogo; monitor-ui; navigation; links.news | Monitor26 / MonitorList | Portada + Monitor; componentes de lista compartidos coordinados con agente de Monitor |
| / Orden de bandas | layout.homeOrder, layout.pages.home.blocks | Home + normalizeHomeOrder | Portada → Visibilidad y orden; industrias separada y migración legacy sin mutar datos |
| /about Encabezado | about título/heroLead/heroParagraph/heroImageAlt; v3.<idioma>.media.about.hero | About + V3PageHeader | Nuestra firma → Encabezado, incluye MediaField conectado por v3Value/onV3Change |
| /about Historia / tríptico | about.subtitle/historyText1/historyText2/boardCaption/boardText/boardImageAlt; media.photos.arteColor | FirmaTexto | Nuestra firma → Historia / Encabezado / Medios; boardImageAlt ya prevalece en el tríptico |
| /about Cifras | about.<idioma>.stats | FirmaTexto | Nuestra firma → Cifras; compartidas con Inicio |
| /about Principios | about.valuesTitle/values | Principios | Nuestra firma → Valores y principios; todas las entradas |
| /about Prioridad | about.priority[] / priorityNotes[] | Prioridad | Nuestra firma → Prioridad; cursiva nativa y formato rico; soporta lista con distinto número de frases |
| /about Siempre hacia adelante | about.bighorn.h/p; about.forwardImage/forwardImageAlt | SiempreAdelante | Nuestra firma → Siempre hacia adelante; editor fotográfico actual, sin etapas de la antigua animación |
| /about Oficina | media.photos.{fachada,biblioteca,detalle,oficinaPrivada,recepcionBanda}, media.officeGallery alt; about.receptionImageAlt; home.firma.caption/alt; officeLabels | Oficina / About | Nuestra firma → Oficina y fotografías / Medios + enlace explícito a la fachada compartida de Portada |
| /about Siguiente | about.nextLabel/nextLabelAria; navigation etiquetas; catálogo practice-groups; links.practices/office | V3NextPage | Nuestra firma → Navegación; no reaparece una práctica fallback cuando catálogo está vacío |
| Menú / submenús | navigation.items/header, chrome.header/langs/search, media.brand, contactData a través de API | Header26 / useSiteNavigation / LangMenu26 | Menús y navegación; etiquetas por ID/ruta y controles globales; alias e idiomas |
| Pie | navigation.footerItems/legalItems/footer, chrome.footer/langs; contactData; media.brand | Footer26 | Menús y navegación / Portada → Menú y pie / Datos compartidos; crédito y acceso CMS editables |
| Buscador | chrome.search strings + emptyTemplate + count{Zero,One,Two,Few,Many,Other}; navigation; APIs catálogos | Search26 | Menú y pie → Búsqueda; resultados Industrias habilitados, etiquetas compartidas, páginas ocultas excluidas |

## Prácticas, Industrias, Socios y fichas

| Página | Bloque/campos | Fuente | Edición | Componente / ancla |
| --- | --- | --- | --- | --- |
| Prácticas índice | Encabezado e introducción | `practices.<idioma>.title/subtitle` | Prácticas → Portada | `client/src/pages/PracticeGroups.tsx:119` |
| Prácticas índice | Fichas, orden, visibilidad y fotografía | Catálogo prácticas: `name/nameEs`, `description/descriptionEs`, `order`, `published`, `imageUrl` | Prácticas → Fichas o `/admin/practice-groups` | `client/src/v3/home/Practicas.tsx:52` |
| Prácticas índice / Inicio | Texto del enlace de cada tarjeta | `home.<idioma>.practicas.ver` | Portada → Prácticas (fuente compartida) | `client/src/v3/home/Practicas.tsx:165` |
| Prácticas índice | Lámina Capacidad de reacción | `about.<idioma>.response`, fallback `v3.<idioma>.firma.reaccion`; logo `media.brand.logoLight` | Prácticas → Capacidad de reacción / Nuestra firma (compartida) | `client/src/pages/PracticeGroups.tsx:128` |
| Prácticas índice | Navegación siguiente | `v3.<idioma>.pagina.next/industries`, `links.industries` | Prácticas → textos compartidos / enlaces | `client/src/pages/PracticeGroups.tsx:197` |
| Ficha Práctica | Nombre, resumen y contenido completo | Catálogo: `name/nameEs`, `description/descriptionEs`, `fullDescription/fullDescriptionEs` | Ficha en catálogo de Prácticas; rich text conserva lema/servicios | `client/src/lib/practiceText.ts:10` |
| Ficha Práctica | Foto, alt y encuadre | Catálogo `imageUrl`; `v3.<idioma>.media.practiceDetails.<slug>.alt/pos`; fallback fuente V3 | Prácticas → Medios y ficha del catálogo | `client/src/pages/PracticeGroupDetail.tsx:401` |
| Ficha Práctica | Equipo relacionado | Catálogo práctica `teamMemberIds`; personas de `/api/team` con regla compartida de publicación | Ficha práctica → Equipo relacionado / ficha persona → Prácticas | `client/src/pages/PracticeGroupDetail.tsx:379` |
| Ficha Práctica | Qué hacemos | `practice-services.<idioma>.title/items.<slug>[]` | Prácticas → Servicios | `client/src/pages/PracticeGroupDetail.tsx:368` |
| Ficha Práctica | Servicios desarrollados | Encabezados y párrafos de `fullDescription/fullDescriptionEs` (Markdown y rich) | Catálogo práctica → Descripción completa | `client/src/pages/PracticeGroupDetail.tsx:646` |
| Ficha Práctica | Láminas comerciales activas | `v3.<idioma>.laminasVivas.comun` y `.placas.diagnostico/despido/compra/estancias` | Prácticas → Láminas; textos, estados, preguntas y etiquetas | `client/src/v3/practicas/LaminaViva.tsx:107` |
| Ficha Litigio | Foto de servicios y alt | `media.photos.obraMazo`; `media.officeGallery[photo=obraMazo].altEs/alt` | Biblioteca / fotos compartidas de oficina | `client/src/v3/practicas/Destacado.tsx:18` |
| Industrias índice | Hero | `industries.<idioma>.hero` (title/lead/text/alt); `v3.<idioma>.media.industries.hero` | Industrias → Portada y Medios | `client/src/pages/Industries.tsx:55` |
| Industrias índice / Inicio | Membresía, orden, textos y fotos de todas las industrias | Catálogo: `published`, `order`, `name/nameEs`, `description/descriptionEs`, `fullDescription/fullDescriptionEs`, `imageUrl`; textos localizados curados `industries.<idioma>.v3.industrias` | Catálogo Industrias en página CMS o `/admin/industry-groups` | `client/src/lib/industryCatalog.ts:5` |
| Industrias índice | Índice, cierre y siguiente | `industries.<idioma>.v3.indice/cierre`, `.next`; `links.team` | Industrias → Contenido y Enlaces | `client/src/v3/industrias/Sectores.tsx:66` |
| Industrias índice | Hero, lista, textos, animación, navegación | `layout.pages.industries.blocks.*` | Industrias → controles junto al bloque / Visibilidad | `client/src/pages/Industries.tsx:69` |
| Socios índice | Hero, títulos, instrucciones y controles del carrusel | `v3.<idioma>.socios`; etiquetas compartidas `chrome`/navegación; `team.<idioma>.subtitle` si existe | Socios y equipo → Contenido compartido; ficha persona | `client/src/pages/Team.tsx:75` |
| Socios índice / fichas / Inicio | Personas, foto, cargo, orden y publicación | Catálogo: `name`, `title/titleEs`, `imageUrl`, `order`, `isPublic`, `published`; helper shared de visibilidad | Socios y equipo → Fichas; `/admin/team/:id/edit` | `client/src/v3/socios/partners.ts:13` |
| Socios índice | Muro de colaboradores | `media.teamMosaic[]`: `mediaPath`, `enabled`, `order`, `altByLanguage`, `focalPoint` | Socios y equipo → Carrusel de colaboradores | `client/src/v3/socios/Equipo.tsx:40` |
| Socios índice | Presencia y mapa | `team.<idioma>.presence`; etiquetas del mapa `industries.<idioma>.v3.mapa`; dirección `contactData` | Socios → Presencia; datos compartidos del mapa | `client/src/pages/Team.tsx:74` |
| Socios índice | Controles independientes | `layout.pages.team.blocks.hero/socios/colaboradores/mapa` (aliases `carrusel/perfiles`) | Socios y equipo → Visibilidad | `client/src/pages/Team.tsx:302` |
| Ficha persona | Identidad, cargo, biografía y fotografía | Catálogo `name`, `title/titleEs`, `role/roleEs`, `bio/bioEs`, `imageUrl` | Socios y equipo → ficha; todos usan CmsText/LeadParagraph | `client/src/pages/TeamMemberDetail.tsx:1244` |
| Ficha persona | Formación, admisiones, idiomas, afiliaciones, rankings, publicaciones y experiencia | Catálogo `education`, `barAdmissions`, `languages`, `affiliations`, `rankings`, `publications`, `experience` | Ficha persona → Biografía y secciones complementarias | `client/src/pages/admin/AdminTeamForm.tsx:894` |
| Ficha persona | Prácticas, equipo y noticias relacionados | IDs de práctica resueltos en API; otros perfiles públicos; notas publicadas vinculadas al autor | Ficha persona → Prácticas relacionadas; catálogo Monitor para notas | `client/src/pages/TeamMemberDetail.tsx:1106` |
| Ficha persona | Etiquetas, botones y navegación | `profile.<idioma>.*`, `v3.<idioma>.perfil`, `links.contact` | Socios y equipo → Perfiles / textos compartidos | `client/src/pages/TeamMemberDetail.tsx:1064` |
| Todas | SEO y elementos compartidos | `seo`, `navigation/chrome`, `contactData`, `media.brand`; catálogos para título/SEO de fichas | Editor de página → SEO; menús/pie y datos compartidos | `client/src/features/site-config/editorMetadata.ts:65` |

## Monitor, formularios y páginas complementarias

| Página/rutas | Bloques y fuente autoritativa | Consumidor | Editor | Evidencia local |
|---|---|---|---|---|
| Monitor `/news`, `/monitor-laboral`; aliases `/articles/*`, `/events/*` | Encabezado: `navigation.labelFor('/news')`, con respaldo `chrome.<lang>.nav[href=/news]`; `news-intro.<lang>`. Filtros/búsqueda/estados/paginación/aviso traducción: `monitor-ui.<lang>`. Notas: catálogo news. Suscripción: `monitor-subscribe.<lang>`. Hero/banda: `media.photos.biblioteca/estancia`; alt de galería. | pages/News.tsx20–127; v3/paginas-sitio/Monitor.tsx143–329,335–361; components/monitor/MonitorList.tsx296–501 | `/admin/page/news`; catálogo `/admin/news` y ficha `/admin/news/:id/edit`; medios compartidos | ES/EN: títulos y extractos enriquecidos se renderizan como cursiva, sin HTML literal; bloque suscripción compartido probado en ficha. |
| Nota `/news/:slug`, `/monitor-laboral/:slug` | Título/extracto/cuerpo/fecha/imagen/documentos/fuente/autores del catálogo. `news-detail.<lang>`: compartir, documento, fuente, autores, relacionadas y errores. Equipo relacionado por API de equipo. Suscripción compartida. Bloques `notaEncabezado`, `notaContenido`, `notaDocumento`, `notaCompartir`, `notaAutores`, `notaRelacionadas`, `suscripcion`. | pages/NewsDetail.tsx110–652; LeadParagraph; MonitorNotas/Suscripcion | Ficha `/admin/news/:id/edit`, etiquetas `/admin/page/news`, fuentes compartidas | ES/EN: formato título/cuerpo y etiqueta de documento; ocultar y reactivar bloques. Enlaces conservan rutas persistentes. |
| Contacto `/contact`, `/contacto` | `contact.<lang>`: título, nota socios, dirección semántica, campos y botones. `contact.validation`, `contact-consent`, `contact-feedback`, `forms.contact`. `v3.<lang>.contacto`: título/pasos/acciones del formulario, oficinas/entrada/captions. Contactos compartidos `contactData` → site-content; prácticas por catálogo. Mosaico `media.contactGallery` con referencia a `media.photos`; alt desde `offices`/galería. | pages/Contact.tsx24–108; v3/contacto/Formulario.tsx26–300; v3/contacto/Oficinas.tsx54–160 | `/admin/page/contact` con secciones V3/medios acotadas (root); fuentes compartidas | ES/EN: títulos enriquecidos; independencia encabezado/datos, mosaico y mapa; cambio de referencia y ocultación de una foto; mensajes de validación personalizados. |
| Carreras `/careers`, `/carreras` | `careers.<lang>`: hero, introducción, perfil, cultura/entorno, banda Pasantías, vacantes vacías/error, instrucciones y CTA. Vacantes del catálogo `/api/jobs`. Correo `contactData.recruitmentEmail`. Fotos `media.photos.areaTrabajo/mesaTrabajo/mezanine` y sus alt; formulario común `forms.careers`, `v3.px.elegirArchivo/sinArchivo`. | pages/Careers.tsx37–405; v3/paginas-extra/Candidatura.tsx19–155 | `/admin/page/careers`, catálogo `/admin/jobs`, medios compartidos | ES/EN: título enriquecido y vacante enriquecida. Estado API de vacantes fallida usa copia CMS. No se exponen campos internos. |
| Pasantías `/careers/interns`, `/pasantias` | `interns.<lang>`: hero y postulación. Correo de reclutamiento compartido. Foto `media.photos.mezanine`, alt galería/fallback `v3.px.mezanineAlt`. Mismo formulario de Carreras. Interruptores `hero`, `formulario`. | pages/Interns.tsx25–190; Candidatura | `/admin/page/interns`; `forms.careers` compartido | ES/EN: copia enriquecida y formulario; ocultación/reactivación independiente. |
| Oficinas `/offices`, `/oficinas` | `officeLabels` para título; `offices.<lang>` para intro, historias, datos/horario, alt y controles de lightbox. `media.officeGallery` orden/visibilidad/referencias; `media.photos` archivos. `/api/office-images` para cargas adicionales. Datos compartidos de contacto. Bloques hero/datos/galeria/horario. | pages/Offices.tsx344–502; v3/paginas-sitio/Oficina.tsx77–207 | `/admin/page/offices`, medios y fotos de oficina | ES/EN: intro enriquecida y horario. Apagar horario conserva teléfono. Fachada explícitamente apagada no reaparece por fallback. |
| Boletín `/newsletter`, `/boletin` | `newsletter.<lang>` para encabezado, etiquetas, consentimiento/validaciones, mensajes. Intro de Monitor compartida `news-intro`; relacionados `news-detail.relatedNews` + catálogo news. `forms.newsletter` control de recepción. Bloques hero/formulario/relacionadas. | pages/Newsletter.tsx271–470 | `/admin/page/newsletter` | ES/EN: título/formulario. Ocultar/reactivar tres bloques. Árabe a390px: RTL y sin overflow horizontal. |
| Baja `/newsletter/unsubscribe`, `/boletin/unsubscribe` | `forms.unsubscribe.<lang>`: título, explicación, botón, éxito, error. Navegación compartida. `noindex` explícito. | pages/NewsletterUnsubscribe.tsx18–83 | Boletín → Formularios/baja, fuente `forms` | ES/EN: título enriquecido y robots noindex. El test NO envía la baja. |
| Privacidad `/privacy-policy`, `/aviso-de-privacidad` | `privacy.<lang>.subtitle/lastUpdated/sections[*]`; título de `chrome.footer.privacy`; `privacy-contact`; contacto/privacidad compartido; foto `media.photos.privado`; índice `v3.px.indice/indiceLabel`. Bloques hero/legal/contacto. | pages/PrivacyPolicy.tsx2296–2358; v3/paginas-extra/Legal.tsx30–219 | `/admin/page/privacy` | ES/EN: subtítulo enriquecido. Ocultar/reactivar hero, cuerpo y banda de contacto por separado. Sin modificar redacción legal. |
| Términos `/terms`, `/terminos` | `terms.<lang>` análogo; título de `chrome.footer.terms`; `terms-contact`; datos compartidos; foto `media.photos.biblioteca`; mismo índice legal. Bloques hero/legal/contacto. | pages/Terms.tsx1965–2027; LegalBody | `/admin/page/terms` | ES/EN: subtítulo enriquecido; bloques independientes. Sin modificar redacción legal. |
| Testimonios `/testimonios`, alias `/testimonials` | `testimonials.<lang>` para hero, estados, Google Reviews y etiqueta de estrellas. Comentarios/personas desde tabla aprobada. URL Google Reviews compartida; imagen `media.photos.vestibulo2`. Bloques hero/lista/estrellas/formulario. | pages/Testimonials.tsx37–156 | `/admin/page/testimonials`, bandeja `/admin/testimonials` | ES/EN: título y comentario enriquecidos sin HTML literal. Nombre de autor sigue texto plano semántico. |
| Invitación `/testimonios/escribir?t=…` | `testimonials.form.<lang>` para todos campos, consentimiento, contador, validación de enlace y envío, errores/éxito y Google Reviews. Comparte visibilidad global Testimonios y bloque formulario. | pages/TestimonialWrite.tsx25–296 | `/admin/page/testimonials` → Formulario de invitación (fieldset raíz añadido por root) | ES/EN: título enriquecido y formulario con token sintético válido. Página apagada impide mostrar formulario. Sin envío real. |
| Página inexistente | `not-found.<lang>` título, explicación, botones y etiqueta de error. Código404 es identificador técnico fijo. Visibilidad global y `contenido`. SEO noindex compartido. | pages/not-found.tsx14–140 | `/admin/page/not-found` | ES/EN: título enriquecido y navegación. Apagador de contenido. |


## Fuentes y límites deliberados

- Los perfiles, prácticas, industrias, notas y vacantes viven en sus catálogos; las páginas no copian su contenido. Los datos de contacto son compartidos y la vista previa privada puede leer el borrador de esa misma fuente.
- La lámina Capacidad de reacción se guarda en `about.<idioma>.response` desde Prácticas. Las cuatro láminas interactivas activas se editan en `v3.<idioma>.laminasVivas`; las fórmulas, geometría y funciones de cálculo permanecen en código. Los arrays que definen las paradas mantienen su longitud.
- La galería de Contacto tiene seis referencias. Su orden mueve imágenes entre las seis posiciones del diseño. Los pies y textos alternativos usan la fuente de Contacto; las fotografías pertenecen a Biblioteca de medios.
- Los nombres, biografías o asuntos que la política pública mantiene privados no se expusieron. Los endpoints de asuntos representativos permanecen vacíos por la política editorial existente. Salario, requisitos y prestaciones de vacantes siguen siendo datos internos y su editor lo explica.
- Los formularios de candidatura, baja e invitación a testimonios tienen copia aprobada ES/EN. Fuera de esos idiomas se mantiene el inglés marcado como tal. No se generaron ni publicaron traducciones de consentimiento o texto legal. Los contenidos principales y las etiquetas revisadas admiten diez idiomas.
- Las rutas antiguas Articles, Events, Experience e IndustryGroups son aliases/redirecciones; sus componentes dormidos no se contabilizan como páginas activas.
- Marcas, iconos, símbolos, numeración de listas, año automático, códigos de estado, parámetros de cálculo, máscaras SVG, retículas y dimensiones intrínsecas son elementos técnicos. No se habilita JavaScript, HTML arbitrario ni fórmulas desde el CMS.
- La baja de correos sigue accesible aunque el Boletín se oculte, para permitir dejar de recibir mensajes.

## Verificación

La edición del CMS se prueba en una base local con fixtures sintéticos y restauración de los datos originales. La comprobación pública de producción es de lectura; no se envían formularios ni se cambian textos del cliente para comprobarlos.

- TypeScript y build de producción.
- `npm run test:cms`: permisos, persistencia, revisión, conflictos, medios, borrador, publicación y restauración.
- `node --import tsx --test server/security/cmsCoverage.test.ts server/security/publicCatalogConnection.test.ts`: registro y fuentes por página, compatibilidad del orden, fotografías, metadatos, visibilidad de catálogos y estructura de láminas.
- Pruebas de formato, render y agentes; localización 10/10 y rutas canónicas/aliases.
- `node --import tsx --test server/security/publicRouteRedirects.test.ts`: redirecciones reales de Express para rutas anidadas.
- `CMS_PUBLIC_QA_URL=http://127.0.0.1:5050 node scripts/test-public-cms-bindings.mjs`: batería reproducible con API simulada, exclusivamente localhost; ES/EN, móvil, RTL, errores, fotos y ocultar/reactivar.
- Portada/Nuestra firma: 35 aserciones UI en Brave aislado, incluyendo cambios guardados en fixture y recarga. Catálogos y fichas: 13 flujos de navegador y seis regresiones unitarias.
- CMS con servidor y base reales locales: lámina de Prácticas con borrador privado/publicación, imagen de Nuestra firma guardada en V3, fotografía de Contacto y formulario de invitación; guardado y recarga. Las imágenes elegidas se decodifican para comprobar que existen.

Las pruebas de navegador de esta revisión usan Brave en macOS, escritorio y móvil simulado. No equivalen a una certificación física de Windows ni a una nueva corrida de Firefox/WebKit. No se afirma una puntuación nueva de Lighthouse.

### Resultado del cierre local

TypeScript y build aprobados. La corrida integrada de Express/Brave terminó con 60 casos aprobados y sin errores de página de la aplicación. Las regresiones de cobertura y catálogos terminaron con 13 pruebas aprobadas; agentes, con 90; localización, con diez idiomas. El guardado, vista previa privada, publicación y recarga de los cuatro bloques indicados se comprobaron con servidor y base local reales. Se restauraron los fixtures al terminar.

El build conserva un aviso informativo de tamaño del bundle del servidor, cercano a 1 MiB. No impidió compilar; esta revisión no sustituye una medición nueva de rendimiento.


### Publicación comprobada en Replit

Corte: 1 de diciembre de 2026, America/Monterrey. Código `a6f7c32`; HEAD integrado en Replit `9730f5d5358eeb17eabd17484f03a88e2bdee5b6`, contiene ese commit. Publicación `0ddc2718`, estado Live observado en Brave. El HTML público referencia `/assets/index-Cib7EK_q.js`, igual que el build auditado. Esta evidencia corresponde al código; la actualización documental posterior no constituye otro despliegue.

- Lectura HTTP: rutas públicas revisadas en español y portadas EN/AR respondieron 200 con el bundle nuevo. Esto prueba el shell servido, no sustituye las aserciones de contenido del navegador.
- `/healthz/` y `/readyz`: 200. El alias `/es/careers/interns` redirige 301 a `/es/pasantias`, conservando la query string.
- `/api/practice-groups` y `/api/industry-groups`: 200 y `Cache-Control: no-store`.
- Brave real, Contacto: las seis fotografías de la galería se decodificaron al desplazarse. Prácticas: la lámina Capacidad de reacción se muestra. No se observaron errores de aplicación en esas dos rutas; se distinguieron los avisos propios de una extensión del navegador.
- La sesión administrativa había caducado. No se modificaron credenciales ni contenido del cliente. La revisión de los campos nuevos dentro del CMS publicado queda pendiente de una sesión autorizada; las pruebas de guardado y publicación descritas arriba fueron locales.

Véase el [contexto vigente](CONTEXTO_ACTUAL_2026-12-01.md) para el alcance, las decisiones y los pendientes de continuación.
