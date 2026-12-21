# TASK-002: Previsualizar, aplicar y conciliar el CSV desde un comando local

**Spec:** [SPEC-001](../specs/SPEC-001.md), AC-1 a AC-4, AC-6 y AC-7.

**Área:** Backend.

## Alcance

- Implementar y documentar un comando local de importación, sin exponer un endpoint. Leer UTF-8 y CSV con comillas y registrar cada fila con su posición y contenido. Validar encabezados, cantidad de columnas, `Id` entero, descripción y clasificación presentes, UPC de doce dígitos y fechas válidas en UTC con segundos y sufijo `Z`; preservar los valores históricos sin sustituirlos por datos actuales.
- Identificar duplicados exactos comparando el contenido de fila, sin distinguir el terminador de línea. Ante filas distintas con el mismo UPC, no elegir un ganador. Registrar los motivos de las filas pendientes y crear categorías y subcategorías solo a partir de productos publicados.
- Por defecto, mostrar una vista previa sin escribir: conciliación del CSV y diferencias con el catálogo, incluidos los UPC que se eliminarían y las filas excluidas que explican una baja cuando se puedan asociar. Exigir una opción explícita para aplicar; recalcular las diferencias al aplicar.
- En una transacción, actualizar por UPC los productos elegibles conservando su identificador interno, insertar los nuevos y eliminar los productos fuera del conjunto elegible. Coordinar la escritura con el CRUD para que el cálculo y la publicación no se intercalen con escrituras concurrentes. No eliminar categorías ni subcategorías existentes. Reaplicar el mismo archivo actualiza el catálogo cuando corresponde; solo la evidencia se deduplica por identidad del archivo y posición de cada fila.
- Informar conteos de filas leídas, productos elegibles, duplicados exactos, filas pendientes, categorías, subcategorías y altas, cambios y bajas efectivas. Si el archivo no puede interpretarse, el encabezado no corresponde, no hay productos elegibles o la persistencia falla, informar el error y salir con estado no exitoso sin reemplazar el catálogo.

## Verificación

- Ejecutar con el CSV entregado: deben quedar 120 filas registradas, con 107 productos, 1 duplicado exacto y 12 filas pendientes; 6 categorías y 19 subcategorías. Todas las filas pendientes tienen motivos y no aparecen en el catálogo operativo.
- Confirmar que un UPC con cero inicial conserva doce dígitos y que dos productos distintos que comparten `Id` de origen tienen identificadores internos distintos.
- Crear un producto ajeno al CSV, editar otro del archivo y eliminar un tercero que siga en él. La vista previa debe mostrar el impacto sin persistirlo; aplicar el mismo CSV debe revertir los tres cambios, conservar el identificador de los UPC actualizados y mantener las 120 filas de evidencia. Repetir sin cambios intermedios no crea duplicados. Aplicar un CSV distinto que deje un UPC previo en conflicto debe advertir y retirar ese producto preservando la evidencia.
- Probar un archivo sin productos elegibles y forzar un fallo de persistencia en una base de prueba. En ambos casos queda intacto el catálogo anterior y no se publica evidencia parcial.
