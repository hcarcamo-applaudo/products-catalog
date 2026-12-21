# TASK-002: Importar y conciliar el CSV desde un comando local

**Spec:** [SPEC-001](../specs/SPEC-001.md), AC-1 a AC-4.

**Área:** Backend.

## Alcance

- Implementar y documentar un comando local de importación, sin exponer un endpoint. Leer UTF-8 y CSV con comillas y registrar cada fila con su posición y contenido. Validar encabezados, cantidad de columnas, `Id` entero, descripción y clasificación presentes, UPC de doce dígitos y fechas válidas en UTC con segundos y sufijo `Z`; preservar los valores históricos sin sustituirlos por datos actuales.
- Identificar duplicados exactos comparando el contenido de fila, sin distinguir el terminador de línea. Ante filas distintas con el mismo UPC, no elegir un ganador. Registrar los motivos de las filas pendientes y crear categorías y subcategorías solo a partir de productos publicados.
- Hacer atómica la publicación del catálogo y su trazabilidad. Reconocer un archivo ya procesado por su identidad de contenido para no recrear ni sobrescribir productos, clasificaciones ni registros de carga. La carga inicial no es una sincronización de archivos modificados.
- Mostrar conteos de filas leídas, productos publicados, duplicados exactos, filas pendientes, categorías y subcategorías. Si el encabezado no corresponde, el archivo no se puede leer o la persistencia falla, informar el error y salir con estado no exitoso.

## Verificación

- Ejecutar con el CSV entregado: deben quedar 120 filas registradas, con 107 productos, 1 duplicado exacto y 12 filas pendientes; 6 categorías y 19 subcategorías. Todas las filas pendientes tienen motivos y no aparecen en el catálogo operativo.
- Confirmar que un UPC con cero inicial conserva doce dígitos y que dos productos distintos que comparten `Id` de origen aparecen con identificadores internos distintos. Repetir sobre la misma base y comprobar que no se crean registros ni se pisan cambios del catálogo.
- Forzar un fallo de persistencia en una base de prueba. El comando falla sin dejar filas, categorías, subcategorías o productos publicados a medias.
