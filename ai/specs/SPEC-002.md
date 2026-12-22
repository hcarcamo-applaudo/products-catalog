# SPEC-002: Administrar productos del catálogo

Referencia: HU-02 (obligatoria).

## Historia de usuario

Como administrador del catálogo, quiero consultar, registrar, editar y eliminar productos, para mantener actualizado el catálogo sin depender del equipo técnico.

## Escenarios y criterios de aceptación

1. **AC-1.** Al abrir el catálogo como administrador, puedo consultar todos los productos. El listado muestra descripción, UPC, categoría, subcategoría, fecha de alta y fecha de modificación; el detalle muestra también el resto de los datos de auditoría.
2. **AC-2.** Si consulto, edito o elimino un producto inexistente, recibo un mensaje claro y no se modifica el catálogo.
3. **AC-3.** Si intento crear o editar sin descripción, UPC, categoría o subcategoría, o con un UPC que no tiene doce dígitos, recibo un error de validación antes de guardar. El sistema rechaza también estos datos si se envían sin usar el formulario.
4. **AC-4.** Si intento usar un UPC de otro producto, el formulario avisa antes de enviar cuando ya conoce el duplicado. El sistema rechaza siempre el conflicto, incluso con solicitudes concurrentes. Editar un producto sin cambiar su UPC no se considera un duplicado.
5. **AC-5.** Puedo elegir códigos existentes para clasificar un producto. Una subcategoría que no pertenece a la categoría seleccionada nunca se guarda.
6. **AC-6.** Al crear un producto, el sistema registra la fecha UTC y el usuario autenticado como autor del alta. Al editarlo, registra la fecha UTC y el usuario autenticado de la última edición sin modificar el alta. El formulario no envía campos de auditoría. Solo la carga por lotes puede escribir la auditoría histórica del CSV. Después de guardar, veo una confirmación y los valores persistidos en el catálogo actualizado.
7. **AC-7.** Para eliminar, debo confirmar la acción. Si cancelo, el producto permanece; si se confirma y la operación es exitosa, desaparece del listado.
8. **AC-8.** Si ocurre un fallo inesperado, veo un mensaje que me permite comunicar la incidencia sin recibir detalles internos.

## Requisitos no funcionales

- Las fechas se intercambian en UTC, en formato ISO 8601 con segundos y sufijo `Z`; el UPC se intercambia como identificador de texto de doce dígitos.
- Los permisos de escritura se comprueban fuera de la interfaz. Los detalles técnicos de errores inesperados se reservan para soporte y no deben exponer credenciales.
- Las fechas y autores de modificación aún no registrados se muestran sin valor. No se inventa una edición previa al alta.

## Tareas

- [TASK-006](../tasks/TASK-006.md): consultas y mutaciones de productos autenticadas en la API.
- [TASK-007](../tasks/TASK-007.md): pantallas de listado, detalle y gestión de productos.
