# Delivery Plan

Las siete historias se registraron inicialmente como borradores. Se refina una historia obligatoria por vez: HU-01, HU-03, HU-02 y HU-04. Después de acordar el alcance de cada historia, se vinculan sus tareas; no se inicia el desarrollo hasta cerrar las obligatorias. Las opcionales quedan en borrador hasta decisión del usuario.

Orden de desarrollo: primero backend en `backend/` (NestJS y PostgreSQL con el Compose existente), luego frontend en `frontend/` (React con Next.js). Dentro de cada fase, entregar por funcionalidad y verificar los criterios de la tarea antes de marcarla `Done`.

## Specs

| Spec | Prioridad | Refinamiento | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| [SPEC-001](../specs/SPEC-001.md) | Obligatoria | Refinada | None | Not started | HU-01: aprobada la carga parcial auditable. Su criterio de inicio de sesión se verifica al disponer de HU-03. |
| [SPEC-002](../specs/SPEC-002.md) | Obligatoria | Borrador | [SPEC-001](../specs/SPEC-001.md), [SPEC-003](../specs/SPEC-003.md) | Not started | HU-02: acordar el contrato de escritura y auditoría. |
| [SPEC-003](../specs/SPEC-003.md) | Obligatoria | Borrador | [SPEC-001](../specs/SPEC-001.md) | Not started | HU-03: acordar el contrato seguro de sesión; usa las cuentas iniciales de HU-01. |
| [SPEC-004](../specs/SPEC-004.md) | Obligatoria | Borrador | [SPEC-002](../specs/SPEC-002.md), [SPEC-003](../specs/SPEC-003.md) | Not started | HU-04: reutiliza las consultas y la sesión del catálogo. |
| [SPEC-005](../specs/SPEC-005.md) | Opcional | Borrador | [SPEC-002](../specs/SPEC-002.md), [SPEC-003](../specs/SPEC-003.md), [SPEC-004](../specs/SPEC-004.md) | Not started | HU-E1: la rúbrica pide Jest; conservar este requisito al refinar. |
| [SPEC-006](../specs/SPEC-006.md) | Opcional | Borrador | None | Not started | HU-E2: no requiere un catálogo cargado; la rúbrica pide integrar `/health` con Compose. |
| [SPEC-007](../specs/SPEC-007.md) | Opcional | Borrador | [SPEC-002](../specs/SPEC-002.md) | Not started | HU-E3: amplía el formulario de productos. |

## Tasks

| Task | Spec | Area | Depends on | Status | Notes |
| --- | --- | --- | --- | --- | --- |
| [TASK-001](../tasks/TASK-001.md) | [SPEC-001](../specs/SPEC-001.md) | Backend | None | Not started | Migraciones, relaciones y procedencia. |
| [TASK-002](../tasks/TASK-002.md) | [SPEC-001](../specs/SPEC-001.md) | Backend | [TASK-001](../tasks/TASK-001.md) | Not started | Comando local y reporte de carga. |
| [TASK-003](../tasks/TASK-003.md) | [SPEC-001](../specs/SPEC-001.md) | Backend | [TASK-002](../tasks/TASK-002.md) | Not started | Integra las cuentas de prueba al procedimiento local; acordar el hash al refinar HU-03. |

## HU-01: hallazgos de la fuente

El [CSV](../../data/productos.csv) contiene **120 registros** sin contar el encabezado. El requisito de publicar todas las filas sin cambios es incompatible con las demás reglas del catálogo:

- Hay dos grupos de UPC repetidos: una fila idéntica repetida y dos filas distintas que comparten UPC. También hay dos grupos con `Id` repetido: la misma fila idéntica y dos productos distintos que tienen UPC diferentes.
- Cinco UPC no cumplen los doce dígitos: uno tiene once dígitos y cuatro contienen caracteres no numéricos. Otro UPC válido empieza por cero.
- Dos filas tienen la clasificación incompleta, una no tiene descripción, tres tienen una fecha de alta no interpretable y una tiene una columna adicional. Algunas anomalías coinciden en la misma fila.
- Dos códigos de subcategoría se reutilizan en distintas categorías. La clave de negocio propuesta para la subcategoría es `(categoría, código de subcategoría)`.

**Decisión aprobada:** conservar las 120 filas con su posición y contenido de origen, pero distinguirlas del catálogo operativo. Colapsar solo duplicados exactos en el catálogo; conservar las dos copias en la trazabilidad. Las filas inválidas o las que comparten un UPC sin ser idénticas quedan pendientes de revisión, sin adivinar correcciones ni elegir un ganador. Usar un identificador interno distinto del `Id` del CSV para admitir productos válidos cuyo `Id` de origen se repite. El resultado esperado del archivo entregado es 107 productos publicados, 1 duplicado exacto y 12 filas pendientes, con 6 categorías y 19 subcategorías operativas. El UPC se conserva como texto de doce dígitos y se usa un comando local de importación, sin ruta pública.

## Diferencias técnicas a revisar con cada historia

Estas propuestas preservan el objetivo de negocio, pero no siguen literalmente partes del PDF. No son contratos aprobados.

| Referencia | Riesgo o contradicción | Propuesta para el refinamiento |
| --- | --- | --- |
| HU-03: credenciales y firma JWT | Contraseñas en URLs o legibles en la base, clave de firma en el cliente y mensajes distintos de rechazo debilitan la autenticación. | Usar `POST /auth/login` con JSON, hash no reversible, mensaje 401 genérico y JWT HS256 con secreto exclusivo del servidor y expiración. |
| HU-03: sesión, transporte y orígenes | Guardar el token en `localStorage` y enviarlo en cuerpos aumenta la exposición; permitir cualquier origen es innecesario. | Evaluar una cookie `HttpOnly` de mismo origen gestionada por Next.js, con protección CSRF en escrituras, y Bearer uniforme de servidor a API. No usar `X-Jwt-Secret` ni CORS abierto. Definir vigencia y cierre de sesión. |
| HU-02: eliminación, auditoría y errores | El PDF mezcla eliminación por GET con un token en el cuerpo. Los campos de auditoría editables y errores internos completos comprometen integridad o confidencialidad. | Usar `DELETE /products/:id` tras confirmación. Generar auditoría de modificaciones desde la sesión y el reloj del servidor; preservar la auditoría histórica del CSV. Devolver errores públicos seguros y reservar el diagnóstico para el servidor. |
| HU-02: UPC duplicado | Descargar el catálogo completo al guardar no evita colisiones concurrentes. | Usar los datos ya cargados o una consulta puntual para el aviso temprano, y una restricción de unicidad para la decisión final (`409`). Mantener `400` para errores de validación y `404` para productos inexistentes. |
| Entrega: configuración y uso de IA | El PDF pide versionar `.env` y una carpeta `ia/`; el repositorio ya organiza sus insumos en `ai/`. | Versionar solo plantillas de configuración y documentar cómo generar la configuración local. Acordar la ubicación final de la evidencia de IA antes de entregar. |

## Conventions

- **Spec** and **Task** rows link to their files. A task's **Spec** column links to its owning spec.
- **Depends on** lists linked prerequisite IDs (`SPEC-NNN` for specs, `TASK-NNN` for tasks), or `None`.
- **Refinamiento** es `Borrador` o `Refinada`, independiente del estado de implementación. Una spec en borrador no tiene tareas; una refinada enlaza al menos una tarea que, en conjunto con las demás, cubre sus criterios.
- **Status** is `Not started`, `In progress`, `Blocked`, or `Done`. Use **Notes** to explain blockers or pending verification.
- Update this plan whenever a spec or task is added or its dependencies or status change. Mark a spec `Done` only after all its tasks are `Done` and its acceptance criteria are verified.
