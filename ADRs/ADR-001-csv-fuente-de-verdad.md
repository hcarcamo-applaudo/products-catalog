# ADR-001: El CSV aplicado es la fuente de verdad del catálogo

**Estado:** Aceptado durante el refinamiento de HU-01.

## Contexto

El mismo catálogo se modifica mediante el CRUD y se carga desde un CSV oficial. El archivo entregado contiene filas inválidas y UPC en conflicto, por lo que se acordó conservar todas las filas como evidencia sin publicar datos que violen las reglas del catálogo.

## Decisión

Aplicar un CSV válido mediante un comando local explícito reemplaza el conjunto de productos operativos por sus filas elegibles. Para un UPC presente se conservan su identificador interno y se restauran los datos del archivo, incluida la auditoría histórica. Se insertan UPC nuevos y se eliminan los UPC que no queden representados por una fila elegible, incluso si estaban en una fila inválida o en conflicto. Volver a aplicar el mismo archivo tiene el mismo efecto sobre el catálogo; no duplica su evidencia ni las cuentas de prueba.

Antes de aplicar se puede consultar el impacto, incluidos los UPC a eliminar y los motivos cuando su fila está excluida. La aplicación es atómica y rechaza archivos con estructura no interpretable o sin productos elegibles. Las cargas no se exponen por HTTP. Se conservan las clasificaciones ya registradas aunque pierdan todos sus productos; el reemplazo solo aplica a productos.

## Consecuencias

Los cambios del CRUD, incluidas altas y bajas, pueden revertirse con la siguiente carga. Se conserva la trazabilidad del CSV, no un historial completo de cambios del catálogo.

**Alternativa futura:** versionar los productos por carga para consultar instantáneas históricas, comparar versiones y recuperar una versión anterior. Queda fuera del alcance actual; si se elige, deberá resolverse cómo preservar o aplicar por separado las modificaciones hechas por usuarios.
