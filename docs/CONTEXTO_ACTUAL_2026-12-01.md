# Contexto actual — Santos & Saucedo

> Base histórica de arquitectura y cobertura. Para estado operativo, recuperación y pruebas posteriores, leer el [corte del 7 de diciembre](CONTEXTO_ACTUAL_2026-12-07.md).

Fecha de corte: **1 de diciembre de 2026**, America/Monterrey. Responsable: equipo de mantenimiento del repositorio; verificación de este corte: Codex. Sustituye como referencia operativa los cortes de octubre y noviembre, que se conservan como historia.

## Repositorio y publicación comprobados

| Referencia | Estado al corte |
| --- | --- |
| Repositorio | `https://github.com/ia-satma/santos-saucedo-page` |
| Carpeta activa | `/Volumes/alejandro /santos saucedo - página web/santos-saucedo-cms` |
| Rama | `main`; antes de esta actualización documental, local y `origin/main` alineados en `a6f7c32` |
| Código auditado y publicado | `a6f7c326a358afee2d74fb80428238b0c89cecb4` |
| HEAD integrado en Replit | `9730f5d5358eeb17eabd17484f03a88e2bdee5b6`, contiene `a6f7c32` y conserva commits propios de Replit |
| Workspace | `https://replit.com/t/santos-and-saucedo/repls/santos-saucedo-page` |
| Publicación observada | `0ddc2718`, estado **Live** y confirmación de publicación en Brave |
| URL pública | `https://santos-saucedo.replit.app/es/` |
| Bundle servido | `/assets/index-Cib7EK_q.js`, coincide con el build del código auditado |
| Dominio futuro | `https://santossaucedo.com`; no se cambió DNS en esta revisión |

Las carpetas vecinas `santos-saucedo-cms-replit-latest` y `santos-saucedo-web` no son la copia editada en este corte. No publicar desde ellas por su nombre sin comprobar su Git y su conexión al runtime.

El commit que contiene este documento es una actualización documental posterior al código indicado. Un push de documentación no constituye otra publicación de Replit. No igualar por fuerza los SHAs de Replit y GitHub: comprobar que el HEAD desplegado contiene el commit de código requerido.

## Arquitectura y decisiones vigentes

- React, Vite y TypeScript en `client`; Express en `server`; PostgreSQL/Drizzle y App Storage en Replit; contratos y defaults en `shared`.
- El CMS vigente es el editor por páginas y bloques en `/admin/page/:pageId`, con fichas enlazadas a sus catálogos. `/admin/site-config/:section` es el respaldo técnico.
- **Puck fue retirado.** No reintroducir builder, dependencia, rutas ni composiciones visuales para resolver una falta de conexión editorial.
- `editorMetadata.ts` organiza páginas, pestañas y fuentes; `shared/publicRoutes.ts` organiza rutas y aliases; `layout.pages` gobierna visibilidad.
- Un dato compartido conserva una sola fuente. Perfiles, prácticas, industrias, noticias y vacantes no se copian en páginas.
- Los campos tipográficos conservan su `string` y usan `TextEditor`, `cmsTextPresentation` y `CmsText`. Las familias permitidas son Newsreader y Hanken Grotesk. El formato guardado prevalece sobre la presentación heredada; abrir un editor no escribe contenido.
- URLs, SEO, alt, datos de contacto e identificadores permanecen planos. Fórmulas, geometría de animaciones y símbolos técnicos permanecen en código, según el inventario.
- GitHub Pages es una exportación estática distinta; no certifica sesiones, guardado, CMS ni agentes de Replit.

## Conexiones corregidas

El [inventario de auditoría](CMS_FRONTEND_AUDIT_2026-12-01.md) registra rutas, bloques, fuentes, componentes, editores y evidencia; el [mapa canónico](CMS_CONTENT_MAP.md) resume la organización.

- Portada: fallback completo en diez idiomas, todos los párrafos de firma/filosofía, cifra de entidades editable, Industrias con orden independiente y catálogos sin resucitar registros ocultos.
- Nuestra firma: fotografía del encabezado desde su bundle V3, Siempre hacia adelante, fotografías compartidas, alt y formato editorial.
- Prácticas: «Capacidad de reacción» escribe `about.<idioma>.response`; las cuatro láminas interactivas activas usan `v3.<idioma>.laminasVivas`. Se conserva su lógica y animación.
- Industrias y Socios: fuentes de catálogos, orden/publicación, controles de bloque conectados y `showOnHome` respetado. Socios, colaboradores, mapa y hero conservan controles independientes.
- Contacto: seis referencias en `media.contactGallery`, elección de fotografía, orden, visibilidad y vista previa. Los datos compartidos de contacto también llegan a la vista previa privada.
- Monitor y fichas: textos enriquecidos, etiquetas, medios, suscripción y bloques relacionados conectados. Testimonios incluye su formulario de invitación en `testimonials.form`.
- Carreras, Pasantías, Oficinas, Boletín, baja, páginas legales y 404: fuentes, estados, medios y gates de bloque registrados y probados en los casos del inventario.
- Menú, pie y búsqueda: `navigation` es la fuente activa de enlaces; las etiquetas derivadas se resuelven por ruta. Las pestañas compartidas muestran solo sus ramas mediante `fields` y preservan el resto al guardar.
- Los endpoints de catálogos de prácticas e industrias responden `Cache-Control: no-store`. Pasantías prioriza el alias específico antes que el prefijo de Carreras y conserva parámetros.

## Evidencia de pruebas del código a6f7c32

Estas pruebas corresponden al cambio de código anterior, no a una nueva ejecución por modificar este documento.

| Comprobación | Entorno y alcance | Resultado |
| --- | --- | --- |
| `npm run check`, `npm run build` | Local y repetidos en Replit antes de republicar | Aprobados |
| `npm run test:cms` | Base local con fixtures sintéticos; permisos, persistencia, conflictos, borradores, publicación y restauración | Aprobado |
| `cmsCoverage.test.ts` y `publicCatalogConnection.test.ts` | Registro, defaults, fuentes, fotos, visibilidad y catálogos | 13 pruebas aprobadas |
| Formato, presentación y render | Suites específicas locales | 19 pruebas aprobadas |
| `npm run test:agents` | Contratos y comportamiento de la suite local; no certifica saldo de proveedores externos | 90 pruebas aprobadas |
| `npm run test:localization` | Estructura de diez idiomas, 576 entradas, 43 secciones | 10/10; no es evaluación jurídica o lingüística |
| Rutas y `publicRouteRedirects.test.ts` | Router y redirecciones reales de Express; incluye Pasantías y query string | Aprobados |
| `CMS_PUBLIC_QA_URL=http://127.0.0.1:5050 node scripts/test-public-cms-bindings.mjs` | Express y Brave en macOS; APIs simuladas, ES/EN, móvil simulado y RTL | 60 casos aprobados |
| Edición real de cuatro bloques | CMS, servidor y base locales: lámina de Prácticas, imagen de Nuestra firma, fotografía de Contacto y formulario de invitación | Guardado, recarga, borrador privado, preview y publicación comprobados; fixtures restaurados |
| Producción, lectura | Bundle nuevo, rutas públicas ES y portadas EN/AR, catálogos, alias y healthchecks | Respuestas esperadas; sin modificar contenido del cliente |
| Brave público, Contacto y Prácticas | Galería de seis imágenes cargada tras scroll; lámina Capacidad de reacción presente | Correctos; sin errores de aplicación observados en esas dos rutas |

El script integrado rechaza destinos de producción y debe seguir ejecutándose solo contra localhost. No ejecutar suites de escritura sobre la base de Replit Production.

## Límites y siguiente comprobación

1. La sesión CMS de producción había caducado al intentar el cierre de lectura. Sigue pendiente verificar los campos nuevos dentro del panel publicado con una sesión autorizada. No cambiar credenciales para resolverlo ni afirmar que se completó esa comprobación.
2. No se repitieron Firefox, WebKit, Windows físico ni Lighthouse en esta revisión. No se afirma una puntuación nueva de 95–100. Permanece el aviso del bundle del servidor cercano a 1 MiB.
3. Los formularios de candidatura, baja e invitación mantienen copia aprobada ES/EN; fuera de esos idiomas se conserva el fallback marcado. No se publicaron traducciones nuevas de consentimientos o texto legal.
4. El incidente de créditos del traductor fue registrado el 18 de noviembre; su saldo actual no se volvió a consultar. Las propuestas y su aprobación humana conservan hash y validaciones.
5. Los asuntos y campos que la política pública mantiene privados siguen privados; no ampliar DTOs públicos para llenar un bloque.
6. En la URL publicada, `/healthz/` y `/readyz` responden 200. `/healthz` sin barra tiene el 404 de edge previamente registrado; no confundirlo con el proceso local ni ocultarlo en un informe.

## Continuación segura

Leer este corte, `AGENTS.md`, `ARCHITECTURE.md`, `CMS_CONTENT_MAP.md` y el inventario antes de cambiar fuentes o editores. Conservar commits locales al sincronizar. Registrar por separado el commit de código, el commit documental, el HEAD integrado en Replit y el bundle realmente servido.

Para cambios solo documentales, comprobar enlaces, `git diff --check` y sincronización de `main`; no declarar una batería nueva del runtime. Para cambios funcionales, ejecutar las pruebas correspondientes y guardar evidencia con entorno y alcance.
