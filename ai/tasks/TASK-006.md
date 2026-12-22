# TASK-006: Exponer el catálogo y sus operaciones de escritura en NestJS

**Spec:** [SPEC-002](../specs/SPEC-002.md), AC-1 a AC-8.

**Área:** Backend.

## Alcance

- Documentar en Swagger `GET /products`, `GET /products/:id`, `POST /products`, `PUT /products/:id`, `DELETE /products/:id`, `GET /categories` y `GET /categories/:categoryCode/subcategories`. Usar autenticación Bearer de [TASK-004](TASK-004.md). El detalle y las respuestas de alta y edición exponen `id` como cadena decimal, `upcDescription`, `upcCode`, `categoryCode`, `subCategoryCode`, `dateAdded`, `updatedDate`, `addedBy` y `modifiedBy`; `updatedDate` y `modifiedBy` pueden ser nulos. El listado incluye al menos clasificación, descripción, UPC y fechas. Los endpoints de categorías y subcategorías devuelven sus códigos.
- Exigir `upcDescription`, `upcCode`, `categoryCode` y `subCategoryCode` en alta y edición completa. Validar el UPC sin perder ceros y comprobar que la subcategoría pertenece a la categoría. Ignorar campos no declarados, incluidos los de auditoría. En alta, inferir usuario y fecha UTC; en edición, actualizar solo los datos de auditoría de modificación. Solo [TASK-002](TASK-002.md) importa auditoría histórica.
- Responder `201` al crear, `200` al actualizar y `204` al eliminar, sin mutaciones por `GET`. Responder `400` para una entrada inválida, `404` ante producto inexistente y `409` si falla la restricción de unicidad de UPC; evitar que escrituras concurrentes omitan esa restricción. En errores inesperados, devolver un mensaje seguro con identificador de incidencia y registrar el diagnóstico sanitizado del lado servidor.

## Verificación

- Consultar todo el catálogo y un detalle, incluidas fechas UTC con segundos y `Z`; comprobar que un ID `bigint` se devuelve sin pérdida y que un UPC con cero inicial conserva doce dígitos.
- Enviar campos obligatorios vacíos, un UPC inválido o una clasificación incompatible: cada entrada debe recibir `400` y no persistir. Enviar una solicitud válida con campos adicionales de auditoría: deben ignorarse. Confirmar que las fechas y autores proceden del servidor y que una edición no cambia el alta.
- Crear concurrentemente con el mismo UPC y comprobar un solo alta y un `409`. Editar sin cambiar el UPC debe funcionar. Consultar, editar o eliminar un producto ausente da `404`. Eliminar por `DELETE` deja de exponer el producto; un fallo inesperado no expone detalles técnicos.
