# Contexto y verificación — 7 de diciembre de 2026

Fecha de corte: 2026-12-07, America/Monterrey. Responsable: mantenimiento del repositorio; comprobaciones de este corte: Codex. Complementa la [arquitectura y contexto del 1 de diciembre](CONTEXTO_ACTUAL_2026-12-01.md) y su [inventario frontend–CMS](CMS_FRONTEND_AUDIT_2026-12-01.md).

## Incidente y recuperación

La revisión `0082a143` falló al arrancar con SQLSTATE `28000` y el mensaje «The endpoint has been disabled». Production Database estaba pausada. Se reanudó la misma base desde Brave; volvió a aceptar `SELECT 1` y a mostrar sus tablas y registros. No se recreó la base, no se restauraron datos y no se cambiaron Secrets ni credenciales. La publicación de recuperación fue `e59e0895`.

El preflight original valida la presencia de configuración; su mensaje de cero advertencias no acredita conectividad. Para un incidente similar, comprobar Production Database y la conexión gestionada del despliegue antes de cambiar código o esquema. Mantener desactivada la copia Development → Production salvo una operación de datos expresamente revisada.

## Correcciones de código

Commit funcional: `1a8fc8d60bb75d7868cfadf325d8403b43a8c564`, subido a `main`.

| Hallazgo | Corrección |
| --- | --- |
| Cuatro avisos de dependencias | `ws` 8.23.1, `fast-xml-parser` 5.12.1, `glob` 14.0.6 y `minimatch` 11.0.10; parches compatibles y lock actualizado. Auditorías completa y de producción terminan en cero vulnerabilidades conocidas. |
| Aviso de aliases TLS de `pg` | Normalizador compartido por servidor y Drizzle que explicita `verify-full` cuando corresponde al comportamiento estricto anterior. Respeta parámetros repetidos y compatibilidad explícita; no desactiva validación de certificados ni imprime conexiones. |
| Bundle del servidor de más de 1 MiB | El build incluye copias exactas de defaults y manifiesto en `dist/runtime`. Servidor final: aproximadamente 995,3 KiB, sin la advertencia anterior. Los fallbacks existentes se conservan. |
| Proporciones falsas en imágenes de Prácticas | Las fotografías versionadas usan sus dimensiones reales; las fotos distintas del CMS no heredan dimensiones ajenas. Se conservan recorte, diseño y fuentes editoriales. |
| Letrero del mapa cortado en Socios móvil | El estilo responsive se aplica al mapa compartido, con dos renglones, ancho disponible y margen. No se elimina la animación ni el SVG de 32 estados. |
| Pérdida de foco al cerrar Oficinas | El visor conserva el botón de origen y lo enfoca al cerrar. La apertura con clic/tap también fija el origen en Safari. No se cambia el componente Dialog global. |

La configuración y los componentes siguen vinculados al CMS actual por formularios. No se reintrodujo Puck, no se duplicaron catálogos y no hubo cambios de esquema.

## Evidencia de pruebas

Las suites de escritura se ejecutaron en bases nuevas locales y workspaces temporales independientes, con medios sintéticos, sin Secrets, buckets ni proveedores externos. Las bases y archivos QA se eliminaron y su limpieza se comprobó. No se ejecutaron suites de escritura en Production.

| Comprobación | Alcance / resultado |
| --- | --- |
| TypeScript y build | Aprobados en el conjunto final; repetidos al integrar en Replit. |
| Suites de código iniciales | 144 pruebas Node aprobadas: agentes, rutas, video/visibilidad, uploads, privacidad, cobertura CMS, catálogos, redirects y formato. No sumar las repeticiones como pruebas diferentes. |
| Regresiones finales | 28 pruebas aprobadas del normalizador TLS, artefactos JSON, catálogos, cobertura y renderer. Las suites de agentes y rutas también se repitieron tras los cambios del servidor. |
| CMS con base real local | Permisos, guardado, revisión/conflicto, borrador privado, vista previa, publicación, restauración y medios aprobados; repetición posterior al cambio TLS aprobada. |
| Flujos públicos locales | 65 comprobaciones aprobadas, incluidos formularios, bandejas, newsletter, orden, navegación, cargas y fronteras de documentos privados. Repetición final aprobada. |
| Chromium, Firefox y WebKit | Batería general anterior a los ajustes visuales: 60 casos aislados por motor, 180 en total, con APIs simuladas en localhost. Contenido ES/EN, RTL, visibilidad, medios, estados de error y presentación de formularios; las regresiones posteriores se detallan por separado. |
| Galería después de corregir foco | Seis combinaciones: Brave, Firefox y WebKit a 1280 y 375 px; apertura, anterior/siguiente, flechas, Escape y Cerrar aprobados. |
| Mapa después de corregir el letrero | Diez casos en Brave local: 320/375/390, inglés, RTL, títulos largos, tableta y escritorio; sin recorte ni errores de página. |
| Dimensiones de fotografías | Lectura de ocho WebP reales; imagen conocida y foto distinta del CMS comprobadas a 1440 y 375 px. |
| Localización | Diez idiomas, 576 entradas y 43 secciones. Es verificación de estructura, no aprobación lingüística o jurídica. |
| HTTP público | 67 comprobaciones de páginas, aliases, fichas y servicios; medios comprobados con HEAD y muestras de bytes/rangos. El único 404 registrado fue `/healthz` sin barra, incidencia de edge conocida. |
| Brave publicado | Páginas principales, cuatro prácticas, cuatro socios, tres notas, móvil, inglés y RTL. Menú con teclado/Escape, búsqueda vacía, validación inicial de Contacto sin enviar datos, galería y movimiento reducido. |

Los resultados de navegador corresponden al código y al entorno indicados; una respuesta 200 del shell no sustituye una prueba de render. Las pruebas de CMS locales no equivalen a una edición autenticada de los datos del cliente en producción.

## Rendimiento de referencia anterior a las correcciones

Lighthouse 13.7.0, perfiles aislados y ejecuciones móvil/escritorio secuenciales contra la URL publicada. Bundle de referencia: `/assets/index-Cib7EK_q.js`.

| Categoría / métrica | Móvil | Escritorio |
| --- | --- | --- |
| Rendimiento | 94 | 95 |
| Accesibilidad | 100 | 100 |
| Buenas prácticas | 100 | 96 |
| SEO | 100 | 100 |
| LCP | 1,58 s | 0,99 s |
| TBT | 109 ms | 0 ms |
| CLS | 0 | 0 |

El aviso de proporciones de Prácticas motivó la corrección. No se suprimieron animaciones para alterar la medición. El ensayo con `json.stringify: false` de Vite no redujo el chunk y se revirtió.

## Límites y operación

- Permanece un chunk público de aproximadamente 540,9 kB sin comprimir / 158,2 kB gzip, que reúne defaults editoriales compartidos. Es una advertencia de build, no una excepción de ejecución. No se elevó el umbral para ocultarla ni se introdujo un plugin de compilación sin una mejora demostrada.
- `/healthz/` y `/readyz` son las rutas de comprobación pública funcionales. El edge mantiene el 404 para `/healthz` exacto sin barra; no afirmar que ese endpoint está corregido.
- No se inició sesión ni se editaron registros en el CMS publicado; se verificaron su pantalla de acceso y la denegación de administración sin sesión. El flujo autenticado se probó con servicios y datos sintéticos locales.
- No se certificaron Windows físico, todos los dispositivos, modos reales de ahorro de energía ni cada nota histórica. Se comprobaron motores y tamaños simulados, además de Brave real en macOS.
- No se invocaron proveedores de IA, correo, entregas externas ni Passkeys físicas para esta batería. No se evaluó la validez jurídica de los contenidos ni se publicaron traducciones nuevas.
- Una medición Lighthouse y una batería aprobada no garantizan ausencia absoluta de errores futuros. Mantener separadas la evidencia de código, el despliegue servido y los límites de prueba.

## Cierre de publicación comprobado

- Código funcional: `1a8fc8d60bb75d7868cfadf325d8403b43a8c564`.
- HEAD integrado en Replit: `1c46e29a85ed7344da88f1598cc9eea2e581dc11`, contiene el commit funcional y conserva el HEAD anterior de Replit.
- Publicación: `3831fe93`, estado Live observado en Brave.
- Bundle público: `/assets/index-DzHS0BLw.js`, coincide con el build final local y el confirmado en Replit.
- TypeScript, build, auditoría de producción sin vulnerabilidades y 16 regresiones específicas aprobados también en Replit.
- HTTP público: portada, configuración y readiness responden 200; el servidor informa `ready: true`.
- Brave publicado: atributos de fotografías 960×1200; letrero del mapa a 375 px termina antes de 327 px; galería avanza y al cerrar restaura el foco al botón original, sin desbordamiento. Sin errores de aplicación observados en esas comprobaciones.
- Telemetría de `3831fe93`, consultada hasta 18:57:54 UTC: sin errores persistentes de DB, crash loop ni el aviso SSL antiguo después del arranque. Se registraron doce sondeos transitorios fallidos antes de estar listo; no se describen como errores persistentes ni se ocultan.
- Regresiones posteriores en Chromium, Firefox y WebKit: seis casos de mapa y dimensiones/foto CMS aprobados sobre el código final.

La actualización documental posterior no equivale a otra publicación de código. El commit funcional y el bundle anteriores son la referencia para reproducir este cierre.


## Lighthouse posterior a la publicación

Lighthouse 13.7.0, Chrome for Testing aislado, una corrida móvil y otra de escritorio secuenciales; mismo bundle `index-DzHS0BLw.js` antes y después. No hubo otra batería propia concurrente ni ajustes para ocultar animaciones.

| Categoría / métrica | Móvil | Escritorio |
| --- | --- | --- |
| Rendimiento | **94** | **96** |
| Accesibilidad | **100** | **100** |
| Buenas prácticas | **100** | **100** |
| SEO | **100** | **100** |
| LCP | 1,54 s | 0,99 s |
| TBT | 166 ms | 0 ms |
| CLS | 0 | 0,009 |
| Speed Index | 5,20 s | 1,76 s |

La auditoría `image-aspect-ratio` pasó en ambos perfiles: el hallazgo de Prácticas está corregido. Persisten oportunidades estimadas de CSS y JavaScript sin usar, imágenes y Speed Index móvil; el rendimiento móvil no alcanzó 95 en esta corrida. No se afirma 100/100 de rendimiento ni se confunde esa puntuación con una garantía funcional.

## Reproducción y evidencia

- `npm run check` y `npm run build`.
- `npm audit` y `npm audit --omit=dev`.
- `node --import tsx --test server/security/databaseUrl.test.ts server/security/runtimeCmsJson.test.ts server/security/publicCatalogConnection.test.ts server/security/cmsCoverage.test.ts server/security/cmsTextRendering.test.tsx`.
- Suites del proyecto `test:agents`, `test:routes`, `test:localization`, `test:video-source`, `test:document-uploads` y `test:privacy`, sin heredar Secrets.
- `test:cms` y `test:public-flows` únicamente con BD y workspace locales nuevos, sin proveedores, buckets ni datos del cliente.
- `scripts/test-public-cms-bindings.mjs`, con APIs simuladas en localhost, ejecutado en los tres motores. Las adaptaciones y capturas de esta revisión se mantuvieron fuera del repositorio.
- Lighthouse sobre `https://santos-saucedo.replit.app/es/`, guardando JSON y verificando el bundle antes y después. Los resultados son una muestra de laboratorio, no datos de campo de todos los usuarios.

Se conservaron los reportes de esta sesión en `/tmp/santos-qa-*dec07*` y `/tmp/santos-lighthouse-*-final-dec07.json`. Son evidencia temporal; este documento registra el resultado persistente y los comandos relevantes. No adjuntar dumps, credenciales, sesiones, URLs privadas ni registros con datos personales a futuros informes.
