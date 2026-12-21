# SPEC-001: Arrancar con el catálogo existente

Referencia: HU-01 (obligatoria).

## Historia de usuario

Como responsable del catálogo, quiero incorporar los datos existentes y conservar su clasificación y procedencia, para empezar a operar sin recapturar el inventario ni perder registros de origen.

## Escenarios y criterios de aceptación

1. **AC-1.** Dada una categoría, puedo identificar sus subcategorías. Dada una subcategoría, puedo identificar su categoría y sus productos. Cada producto operativo pertenece a una sola subcategoría.
2. **AC-2.** Dado un registro de origen válido, al ejecutar la carga inicial tengo acceso al producto con su descripción, UPC, clasificación y datos históricos de auditoría. Un UPC de doce dígitos conserva sus ceros iniciales.
3. **AC-3.** Al cargar el archivo, puedo rastrear cada fila hasta su posición y contenido originales. Un duplicado exacto no crea otro producto. Una fila inválida o un conjunto de filas distintas con el mismo UPC queda pendiente de revisión, con sus motivos y sin corrección automática. Dos filas válidas con distinto UPC pueden publicarse aunque compartan el mismo `Id` de origen.
4. **AC-4.** Al cargar el CSV entregado en un entorno limpio, el resumen concilia 120 filas: 107 productos publicados, 1 duplicado exacto y 12 filas pendientes. El catálogo operativo queda con 6 categorías y 19 subcategorías. Si repito la carga con el mismo archivo, no se duplica el catálogo, el registro de filas ni las cuentas.
5. **AC-5.** Terminada la carga inicial, las dos cuentas de prueba pueden iniciar sesión con los roles previstos en [SPEC-003](SPEC-003.md).
6. **AC-6.** Antes de aplicar una recarga, puedo revisar las altas, modificaciones y bajas previstas sin cambiar datos. Al aplicarla expresamente, incluso si es el mismo archivo, el catálogo de productos coincide con las filas elegibles del CSV: se restauran los datos cambiados, reaparecen los productos eliminados que siguen en el archivo y desaparecen los que ya no tienen una fila elegible. Las clasificaciones existentes y las cuentas no se eliminan.
7. **AC-7.** Si el archivo no puede interpretarse de forma fiable o no contiene ningún producto elegible, se informa la causa y no se reemplaza el catálogo.

## Requisitos no funcionales

- El modelo y la carga se pueden reproducir en un entorno limpio. El procedimiento se documenta para el operador.
- El catálogo operativo mantiene integridad referencial y un UPC único por producto. La identidad interna no debe confundir un identificador de origen repetido con un registro único.
- Si la operación de carga falla de forma inesperada, el diagnóstico no se presenta como un resultado exitoso y no queda una carga de catálogo parcialmente aplicada.
- La [decisión de reemplazo](../../ADRs/ADR-001-csv-fuente-de-verdad.md) no incluye el versionado histórico de los productos.

## Tareas

- [TASK-001](../tasks/TASK-001.md): modelo reproducible del catálogo y de la trazabilidad.
- [TASK-002](../tasks/TASK-002.md): importación inicial y conciliación del CSV.
- [TASK-003](../tasks/TASK-003.md): aprovisionamiento de las cuentas de prueba.
