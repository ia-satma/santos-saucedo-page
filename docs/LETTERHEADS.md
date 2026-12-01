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

## Documentos de referencia

El cargador de insumos se comparte con Post y carruseles y Presentaciones. Recibe PDF con texto, DOCX, PPTX, TXT, MD y TEX. Admite hasta 20 documentos, 100 MB por archivo y 200 MB por conjunto. Las cargas pasan por validación de formato, análisis de malware, comprobación de texto legible y almacenamiento privado antes de aparecer en la lista.

Los documentos antiguos DOC y PPT requieren guardarse como DOCX o PPTX. Un PDF escaneado sin texto o un archivo vacío genera un aviso al cargarlo. Los archivos de un lote que ya terminaron de subir se conservan si otro falla. La generación espera a que termine la carga.

En membretes, el texto final combinado admite hasta 200.000 caracteres. Post, carruseles y Presentaciones aplican sus propios límites de material editorial. Los nombres conservan acentos y extensión incluso cuando se acortan para mostrarlos.

## Pruebas

- `npm run check`
- `npm run build`
- `npm run test:document-uploads`
- `npm run test:documents-api`
- `npm run test:letterheads`
- Importación real de los DOCX Carta y Oficio recibidos.
- Generación de los 14 fondos nuevos y los 4 identificadores legacy.
- Comprobación de tamaño de página en DOCX y PDF.
- Rechazo de un formato de Word incompatible con el formato elegido.
