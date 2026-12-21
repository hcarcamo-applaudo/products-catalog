# SPEC-004: Consultar el catálogo como manager

Referencia: HU-04 (obligatoria).

## Historia de usuario

Como manager, quiero consultar el listado y el detalle de los productos sin opciones de escritura, para revisar el catálogo sin riesgo de cambiarlo por error.

## Escenarios y criterios de aceptación

1. **AC-1.** Con una sesión de manager, puedo consultar el mismo listado y los mismos datos de detalle que un administrador, incluidas ambas clasificaciones y las fechas en el listado.
2. **AC-2.** No veo controles para crear, editar ni eliminar, y no puedo abrir un formulario de escritura navegando directamente.
3. **AC-3.** Si intento crear, editar o eliminar fuera de la interfaz con una sesión válida de manager, se rechaza la operación por falta de permisos y el producto no cambia.

## Requisitos no funcionales

- El permiso de solo lectura debe ser efectivo aunque el cliente no aplique las restricciones visuales.

## Tareas

Pendientes del refinamiento de HU-04.
