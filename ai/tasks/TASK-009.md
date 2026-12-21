# TASK-009: Integrar la navegación de solo lectura de manager en Next.js

**Spec:** [SPEC-004](../specs/SPEC-004.md), AC-1, AC-2 y AC-4.

**Área:** Frontend.

## Alcance

- Reutilizar listado y detalle de [TASK-007](TASK-007.md). Usar el rol devuelto por la sesión validada para ocultar acciones de alta, edición y eliminación a manager y bloquear la navegación directa a formularios de escritura.
- Mantener las acciones permitidas para admin. Tratar el `403` devuelto por la API como denegación, sin convertirlo en pérdida de sesión ni mostrar un éxito.

## Verificación

- Entrar como manager y consultar listado y detalle con los mismos campos que admin. Comprobar que no hay controles de escritura y que abrir directamente una ruta de alta o edición no muestra el formulario ni admite cambios.
- Volver a entrar como admin y comprobar que los controles y rutas de escritura siguen disponibles. Sin sesión válida, comprobar que el catálogo requiere ingreso.
