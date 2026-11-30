# Hojas membretadas

## Catálogo actual

El apartado `/admin/documents` ofrece siete diseños oficiales en dos tamaños.

- Carta usa 8.5 × 11 pulgadas.
- Oficio usa 8.5 × 13 pulgadas.
- El fondo y los márgenes se toman de los archivos Word recibidos.
- El texto continúa siendo editable en Word y PDF.

Los archivos de referencia se convirtieron a fondos PNG versionados en `client/public/letterheads/`. Los identificadores nuevos terminan en `-carta` o `-oficio`. Los cuatro identificadores antiguos siguen disponibles para que documentos ya guardados puedan regenerarse.

## Añadir diseños

Desde el mismo apartado se puede cargar una imagen PNG, JPG o WebP, o un DOCX. Se selecciona Carta u Oficio antes de cargarlo. El servidor valida el tipo, el contenido, la proporción, los márgenes y el escaneo de malware, y guarda el fondo en App Storage privado.

Un DOCX cargable debe tener una sola imagen PNG, JPG o WebP que cubra la página completa en el encabezado. La imagen debe estar anclada al origen de la página, con `behindDoc="1"`, sin texto adicional, sin pie separado y sin macros. Si se necesita otro diseño, se exporta como imagen de página completa.

## Flujo de generación

1. Se elige el formato.
2. Se elige el diseño.
3. Se escribe o se pega el contenido.
4. Se genera el Word y el PDF.
5. Se revisa la vista previa y se descarga la versión.

Cada versión guarda el identificador del diseño, el texto y los archivos privados. El conflicto de edición conserva la versión más reciente y evita sobrescribirla.

## Pruebas

- `npm run check`
- `npm run build`
- Importación real de los DOCX Carta y Oficio recibidos.
- Generación de los 14 fondos nuevos y los 4 identificadores legacy.
- Comprobación de tamaño de página en DOCX y PDF.
- Rechazo de un formato de Word incompatible con el formato elegido.
