# SPEC-006: Detectar si el catálogo está disponible

Referencia: HU-E2 (opcional).

## Historia de usuario

Como operador del sistema, quiero conocer la disponibilidad del servicio y de su base de datos, para detectar interrupciones sin probar flujos manualmente.

## Escenarios y criterios de aceptación

1. **AC-1.** Si el servicio responde y puede consultar la base, la comprobación indica que está disponible.
2. **AC-2.** Si falla la conexión a la base, la comprobación indica que el servicio no está listo, sin revelar detalles internos.
3. **AC-3.** El entorno local distingue automáticamente un servicio disponible de uno que no lo está, usando la misma comprobación.

## Tareas

Pendientes hasta que se decida refinar HU-E2.
