# SPEC-005: Verificar reglas críticas del catálogo automáticamente

Referencia: HU-E1 (opcional).

## Historia de usuario

Como responsable del producto, quiero repetir verificaciones automáticas de las reglas del catálogo y del acceso, para detectar regresiones antes de entregar cambios.

## Escenarios y criterios de aceptación

1. **AC-1.** Las verificaciones detectan regresiones al guardar sin datos obligatorios o con un UPC duplicado.
2. **AC-2.** Las verificaciones distinguen un inicio de sesión válido de uno inválido y detectan si un manager adquiere permisos de escritura.
3. **AC-3.** Un colaborador puede ejecutar todas estas verificaciones con un comando documentado y obtener un fallo visible cuando una regla deja de cumplirse.

## Requisitos no funcionales

- Las verificaciones son repetibles e independientes de las credenciales y los datos de un entorno real.

## Tareas

Pendientes hasta que se decida refinar HU-E1.
