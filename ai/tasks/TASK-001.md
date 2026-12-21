# TASK-001: Crear el modelo reproducible del catálogo

**Spec:** [SPEC-001](../specs/SPEC-001.md), AC-1 a AC-4.

**Área:** Backend.

## Alcance

- Crear migraciones reproducibles en PostgreSQL usando el Compose del repositorio. Relacionar categoría, subcategoría y producto mediante claves foráneas; un mismo código de subcategoría puede existir en dos categorías distintas.
- Dar a cada producto un identificador interno independiente del `Id` del CSV. Guardar el UPC como texto de doce dígitos con unicidad global; guardar las fechas de auditoría como instantes UTC y mantener los valores históricos de autoría.
- Modelar la procedencia de cada carga y de cada fila (identidad del archivo, posición, contenido original, resultado, motivos y vínculo al producto cuando corresponda). Las filas pendientes no relajan las restricciones del catálogo.

## Verificación

- Aplicar las migraciones sobre una base vacía. Existen las relaciones y se pueden recorrer en ambos sentidos.
- La base rechaza un UPC repetido, un UPC con formato inválido y una referencia de clasificación inexistente. Acepta el mismo código de subcategoría en categorías distintas y devuelve sin cambios un UPC con cero inicial.
