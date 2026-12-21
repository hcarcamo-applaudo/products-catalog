# TASK-001: Crear el modelo reproducible del catálogo

**Spec:** [SPEC-001](../specs/SPEC-001.md), AC-1 a AC-4 y AC-6.

**Área:** Backend.

## Alcance

- Crear migraciones reproducibles con TypeORM y PostgreSQL usando el Compose del repositorio. Usar `categories.code` como clave y `(category_code, code)` como clave de `sub_categories`. Exigir una clave foránea no nula desde cada producto al par de subcategoría; no asumir que su código es globalmente único.
- Dar a cada producto un `product_id` generado (`bigint`) independiente del `Id` del CSV. Persistir `upc_description` y `upc_code` como texto; exigir a este último doce dígitos y unicidad global. Guardar las fechas de auditoría como `timestamptz` y preservar los valores históricos de autoría.
- Modelar la evidencia por identidad de contenido del archivo, con posición, contenido original, resultado y motivos por fila. Preservarla al eliminar productos operativos; no sujetar el historial a una eliminación en cascada. Las filas pendientes no relajan las restricciones del catálogo.

## Verificación

- Aplicar las migraciones sobre una base vacía. Existen las relaciones y se pueden recorrer en ambos sentidos.
- La base rechaza un UPC repetido o con formato inválido y una clasificación nula o inexistente. Acepta el mismo código de subcategoría en categorías distintas y devuelve sin cambios un UPC con cero inicial. Eliminar un producto no borra la evidencia de origen.
