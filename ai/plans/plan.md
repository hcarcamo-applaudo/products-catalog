# Delivery Plan

Las cuatro historias obligatorias (HU-01, HU-03, HU-02 y HU-04) están refinadas y sus tareas están definidas. Las tres opcionales quedan en borrador hasta decisión del usuario. El desarrollo empezó por HU-01.

Orden de desarrollo: primero backend en `backend/` (NestJS y PostgreSQL con el Compose existente), luego frontend en `frontend/` (React con Next.js). Dentro de cada fase, entregar por funcionalidad y verificar los criterios de la tarea antes de marcarla `Done`.

La [solución propuesta](../prompts/03-proposed-solution-and-refinement.md) define TypeScript y pnpm con versión local de Node.js; para el backend, REST, Swagger, TypeORM con migraciones y seeders, y `class-validator` con `class-transformer`. Vitest es la propuesta para pruebas unitarias; Jest sigue siendo un requisito explícito de la rúbrica de HU-E1.

## Specs

| Spec | Prioridad | Refinamiento | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| [SPEC-001](../specs/SPEC-001.md) | Obligatoria | Refinada | None | Done | Modelo, carga, hashes e ingreso con las dos cuentas sembradas verificados. |
| [SPEC-002](../specs/SPEC-002.md) | Obligatoria | Refinada | [SPEC-001](../specs/SPEC-001.md), [SPEC-003](../specs/SPEC-003.md) | Done | Verificados CRUD, clasificación, auditoría, conflictos y errores en API y navegador. |
| [SPEC-003](../specs/SPEC-003.md) | Obligatoria | Refinada | None | Done | Verificados ingreso, expiración y renovación, revocación y sesión del navegador. |
| [SPEC-004](../specs/SPEC-004.md) | Obligatoria | Refinada | [SPEC-002](../specs/SPEC-002.md), [SPEC-003](../specs/SPEC-003.md) | Done | Verificados el acceso de solo lectura y la matriz de roles en la API y el navegador. |
| [SPEC-005](../specs/SPEC-005.md) | Opcional | Borrador | [SPEC-002](../specs/SPEC-002.md), [SPEC-003](../specs/SPEC-003.md), [SPEC-004](../specs/SPEC-004.md) | Not started | HU-E1: la rúbrica pide Jest; conservar este requisito al refinar. |
| [SPEC-006](../specs/SPEC-006.md) | Opcional | Borrador | None | Not started | HU-E2: no requiere un catálogo cargado; la rúbrica pide integrar `/health` con Compose. |
| [SPEC-007](../specs/SPEC-007.md) | Opcional | Borrador | [SPEC-002](../specs/SPEC-002.md) | Not started | HU-E3: amplía el formulario de productos. |

## Tasks

| Task | Spec | Area | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| [TASK-001](../tasks/TASK-001.md) | [SPEC-001](../specs/SPEC-001.md) | Backend | None | Done | Migración y reversión verificadas en PostgreSQL 16, incluidas restricciones y trazabilidad. |
| [TASK-002](../tasks/TASK-002.md) | [SPEC-001](../specs/SPEC-001.md) | Backend | [TASK-001](../tasks/TASK-001.md) | Done | Verificados los conteos del CSV, la recarga, la reversión ante fallos y las escrituras concurrentes en PostgreSQL 16. |
| [TASK-003](../tasks/TASK-003.md) | [SPEC-001](../specs/SPEC-001.md) | Backend | [TASK-002](../tasks/TASK-002.md) | Done | Verificados los dos roles, los hashes Argon2id y que repetir el comando conserva las cuentas existentes. |
| [TASK-004](../tasks/TASK-004.md) | [SPEC-003](../specs/SPEC-003.md) | Backend | [TASK-003](../tasks/TASK-003.md) | Done | Ingreso, expiración, renovación concurrente y revocación verificados en PostgreSQL 16. |
| [TASK-005](../tasks/TASK-005.md) | [SPEC-003](../specs/SPEC-003.md) | Frontend | [TASK-004](../tasks/TASK-004.md) | Done | Verificados cookies HttpOnly, origen, renovación, cierre y reemplazo de sesión en navegador. |
| [TASK-006](../tasks/TASK-006.md) | [SPEC-002](../specs/SPEC-002.md) | Backend | [TASK-001](../tasks/TASK-001.md), [TASK-004](../tasks/TASK-004.md) | Done | Verificados CRUD, auditoría, roles, conflictos concurrentes y errores seguros. |
| [TASK-007](../tasks/TASK-007.md) | [SPEC-002](../specs/SPEC-002.md) | Frontend | [TASK-005](../tasks/TASK-005.md), [TASK-006](../tasks/TASK-006.md) | Done | Verificados listado, detalle, formularios, auditoría UTC y cancelación y confirmación de eliminación. |
| [TASK-008](../tasks/TASK-008.md) | [SPEC-004](../specs/SPEC-004.md) | Backend | [TASK-004](../tasks/TASK-004.md), [TASK-006](../tasks/TASK-006.md) | Done | Verificados en PostgreSQL los permisos de admin y manager, el rechazo de roles no contemplados y los `401` sin sesión válida. |
| [TASK-009](../tasks/TASK-009.md) | [SPEC-004](../specs/SPEC-004.md) | Frontend | [TASK-007](../tasks/TASK-007.md), [TASK-008](../tasks/TASK-008.md) | Done | Verificados listado y detalle equivalentes, formularios solo para admin y manejo de `403` sin cerrar la sesión. |

## HU-01: hallazgos de la fuente

El [CSV](../../data/productos.csv) contiene **120 registros** sin contar el encabezado. El requisito de publicar todas las filas sin cambios es incompatible con las demás reglas del catálogo:

- Hay dos grupos de UPC repetidos: una fila idéntica repetida y dos filas distintas que comparten UPC. También hay dos grupos con `Id` repetido: la misma fila idéntica y dos productos distintos que tienen UPC diferentes.
- Cinco UPC no cumplen los doce dígitos: uno tiene once dígitos y cuatro contienen caracteres no numéricos. Otro UPC válido empieza por cero.
- Dos filas tienen la clasificación incompleta, una no tiene descripción, tres tienen una fecha de alta no interpretable y una tiene una columna adicional. Algunas anomalías coinciden en la misma fila.
- Un código de subcategoría se reutiliza entre categorías no vacías. La clave de negocio para la subcategoría es `(categoría, código de subcategoría)` y todo producto requiere una referencia válida. El ERD propuesto se ajusta también para persistir `upc_description`.

**Decisión aprobada:** conservar las 120 filas con su posición y contenido de origen, pero distinguirlas del catálogo operativo. Colapsar solo duplicados exactos en el catálogo; conservar las dos copias en la trazabilidad. Las filas inválidas o las que comparten un UPC sin ser idénticas quedan pendientes de revisión, sin adivinar correcciones ni elegir un ganador. Usar un identificador interno distinto del `Id` del CSV para admitir productos válidos cuyo `Id` de origen se repite. El resultado esperado del archivo entregado es 107 productos publicados, 1 duplicado exacto y 12 filas pendientes, con 6 categorías y 19 subcategorías operativas. El UPC se conserva como texto de doce dígitos y se usa un comando local de importación, sin ruta pública.

**Recarga:** el usuario confirmó que el CSV manda. Aplicarlo explícitamente, aunque sea el mismo archivo, sobrescribe el CRUD y elimina productos que no queden representados por una fila elegible. La vista previa informa el impacto; las cuentas y la evidencia se conservan. El [ADR-001](../../ADRs/ADR-001-csv-fuente-de-verdad.md) registra el alcance y el versionado de productos por carga como alternativa futura.

## HU-03: contrato de sesión

El [ADR-002](../../ADRs/ADR-002-sesion-jwt-revocable.md) registra las desviaciones del PDF: ingreso con `POST` JSON, rechazo genérico, Argon2id, JWT HS256 de 15 minutos con secreto exclusivo de la API, renovación rotativa con máximo de 5 días, única sesión por usuario y revocación inmediata. Next.js usa cookies `HttpOnly` de mismo origen; NestJS recibe el JWT por Bearer para rutas protegidas.

## HU-02: escritura, auditoría y errores

- La eliminación usa `DELETE` con confirmación. El CRUD no acepta valores de auditoría: toma fechas UTC del servidor y autores de la sesión. Solo el lote del CSV persiste la auditoría que trae el archivo.
- La API ignora las propiedades no declaradas en los DTO de entrada, incluidas las de auditoría, sin omitir la validación de los campos declarados.
- El formulario comprueba duplicados con datos ya disponibles; la base decide de forma definitiva y la API devuelve `409`. Se devuelve `400` para entradas inválidas, `404` para un producto ausente y un diagnóstico público seguro con identificador de incidencia para fallos inesperados.

## HU-04: permisos por rol

El [ADR-003](../../ADRs/ADR-003-autorizacion-por-rol.md) registra la decisión de implementar solo los roles actuales: `admin` consulta y modifica; `manager` consulta. Se descartan por ahora las tablas de permisos configurables propuestas.

## Diferencias técnicas pendientes

Estas propuestas preservan el objetivo de negocio, pero no siguen literalmente partes del PDF.

| Referencia | Riesgo o contradicción | Propuesta para el refinamiento |
| --- | --- | --- |
| Entrega: configuración y uso de IA | El PDF pide versionar `.env` y una carpeta `ia/`; el repositorio ya organiza sus insumos en `ai/`. | Versionar solo plantillas de configuración y documentar cómo generar la configuración local. Acordar la ubicación final de la evidencia de IA antes de entregar. |

## Conventions

- **Spec** and **Task** rows link to their files. A task's **Spec** column links to its owning spec.
- **Depends on** lists linked prerequisite IDs (`SPEC-NNN` for specs, `TASK-NNN` for tasks), or `None`.
- **Refinamiento** es `Borrador` o `Refinada`, independiente del estado de implementación. Una spec en borrador no tiene tareas; una refinada enlaza al menos una tarea que, en conjunto con las demás, cubre sus criterios.
- **Status** is `Not started`, `In progress`, `Blocked`, or `Done`. Use **Notes** to explain blockers or pending verification.
- Update this plan whenever a spec or task is added or its dependencies or status change. Mark a spec `Done` only after all its tasks are `Done` and its acceptance criteria are verified.
