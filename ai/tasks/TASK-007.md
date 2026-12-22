# TASK-007: Integrar las pantallas de gestión del catálogo en Next.js

**Spec:** [SPEC-002](../specs/SPEC-002.md), AC-1 a AC-8.

**Área:** Frontend.

## Alcance

- Mostrar el listado y el detalle con descripción, UPC, clasificación y fechas; incluir la auditoría en detalle. Integrar las peticiones mediante el servidor Next.js, usando [TASK-005](TASK-005.md) y el contrato de [TASK-006](TASK-006.md).
- Añadir el formulario de alta y edición para administrador, con validación de los cuatro campos de producto, clasificación mediante los códigos existentes y auditoría de solo lectura. Avisar antes de enviar si el listado disponible ya identifica el UPC como duplicado, excluyendo el producto editado. No descargar otra vez el catálogo completo solo para ese aviso; manejar siempre el `409` de la API.
- Usar una acción explícita para eliminar, con confirmación antes de emitir `DELETE`. Mostrar éxito y actualizar el catálogo tras cambios confirmados; mantener el formulario o la fila si la petición falla. Mostrar mensajes claros para validación, duplicados, inexistencia y fallos inesperados sin exhibir datos internos.

## Verificación

- Como administrador, consultar el listado y detalle; crear, editar y eliminar un producto de prueba. Comprobar la auditoría devuelta, la confirmación de cada operación exitosa y el listado actualizado.
- Enviar datos incompletos o con UPC inválido y comprobar el mensaje de campo; probar duplicado conocido y un `409` provocado por una escritura concurrente; editar conservando el UPC debe funcionar.
- Cancelar una eliminación y comprobar que no se emite la mutación. Simular un `404` o un fallo de servidor: el usuario recibe el mensaje adecuado y la interfaz no informa un éxito falso.
