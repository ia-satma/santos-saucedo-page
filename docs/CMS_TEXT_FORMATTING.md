# Formato de textos del sitio

Los campos editoriales de las páginas y las fichas ofrecen **Editar texto**. La vista inicial muestra el texto con su formato. El editor se abre en el mismo campo y conserva el flujo de guardado de la pantalla donde aparece.

## Uso

1. Abre la página o ficha y localiza el bloque.
2. Pulsa **Editar texto** y selecciona las palabras que quieres cambiar.
3. Aplica negrita, cursiva, subrayado o tachado. Selecciona **Original del sitio**, **Newsreader · títulos** o **Hanken Grotesk · texto**. Los tamaños son relativos para conservar la adaptación a móvil.
4. En los textos largos también puedes usar listas, subtítulos, citas, enlaces y alineación. Los títulos y botones mantienen su estructura y no admiten enlaces dentro de otros enlaces.
5. Usa las acciones de la pantalla para guardar. En el editor de páginas, **Guardar borrador** conserva el cambio en privado y **Publicar cambios** lo muestra públicamente. El directorio técnico y los catálogos conservan sus acciones de guardado existentes.
6. Puedes usar **Quitar formato**, **Deshacer** y **Rehacer**. Al cambiar de idioma, el historial corresponde al texto del idioma seleccionado.

Los destinos de enlaces, slugs, SEO, correos, teléfonos, textos alternativos y etiquetas exclusivamente accesibles conservan campos planos. Las palabras rotatorias y la frase que controla su detección en el Hero conservan su edición de texto plano para no alterar la animación. Los textos de apoyo del Hero sí admiten formato.

## Formato existente al abrir

El editor y su vista inicial cargan la presentación del apartado público: familia del sitio, peso, alineación y mayúsculas. «Original del sitio» indica la familia heredada. El lienzo de texto usa un tamaño de lectura cómodo; no intenta reproducir el tamaño de un Hero dentro del formulario.

Los énfasis de **Nuestra firma → Prioridad y frases** cargan la cursiva original incluso cuando su valor antiguo es texto plano. Quitarla guarda una elección normal explícita y la web no vuelve a aplicarla. Los textos legales cargan sus etiquetas destacadas y listas. El comentario de Testimonios permite formato y muestra las marcas guardadas.

La presentación de cada campo se define en `shared/cmsTextPresentation.ts` y se pasa desde los formularios explícitos, el directorio técnico y Navegación. Abrir un editor no modifica el contenido ni crea un borrador. Un valor con formato guardado siempre conserva sus marcas y prevalece sobre el énfasis antiguo. Los pesos y mayúsculas del diseño no se convierten en marcas de negrita o texto en mayúsculas dentro de los datos.

## Fuente y seguridad

- Se mantiene el tipo `string` de los catálogos y `site_config`. Los textos sin formato mantienen su valor anterior.
- El formato nuevo utiliza un contenedor versionado `span[data-ss-text="1"]` y un conjunto cerrado de etiquetas y atributos definido en `shared/cmsText.ts`.
- El servidor valida la estructura, las familias del sitio, tamaños relativos, alineación y destinos de enlaces. No acepta código, estilos arbitrarios, imágenes ni fuentes externas dentro de un texto.
- `CmsText` crea elementos React permitidos y mantiene la semántica del título, párrafo o botón que lo contiene. No utiliza `dangerouslySetInnerHTML`.
- `cmsPlainText` se usa para SEO, datos estructurados, búsqueda, slugs, iniciales y etiquetas accesibles derivadas del contenido. El marcado inválido de datos antiguos permanece inerte.
- Las traducciones protegen etiquetas y atributos. La revisión verifica estructura, fuentes, tamaños, enlaces y `sourceHash` antes de aprobar.
- Las animaciones por palabras conservan las marcas de cada palabra. El renderer público no importa Tiptap, que se carga en el CMS.

## Verificación

`npm run check`, `npm run build`, `npm run test:cms`, `npm run test:agents` y las pruebas `server/security/cmsText.test.ts`, `cmsTextPresentation.test.ts`, `cmsTextRendering.test.tsx` y `translationQa.test.ts`.

Para una regresión completa, editar un título y un párrafo desde el CMS, guardar borrador, recargar, comprobar que no son públicos, publicar, verificar las rutas ES/EN y restaurar la versión anterior como borrador. Comprobar también móvil, RTL, enlaces y movimiento reducido.

La [auditoría del 1 de diciembre](CMS_FRONTEND_AUDIT_2026-12-01.md) registra los consumidores activos y las pruebas realizadas. El [contexto vigente](CONTEXTO_ACTUAL_2026-12-01.md) distingue la edición real de cuatro bloques locales de la cobertura con fixtures y de la lectura en producción; no implica una edición manual de cada campo publicado.
