# Uso de IA

Se usó GitHub Copilot en VS Code para contrastar la prueba técnica con el repositorio y el CSV, separar las historias y preparar su refinamiento. El [prompt de refinamiento](prompts/02-project-refinement.md) y el [plan de entrega](plans/plan.md) registran el proceso y las decisiones pendientes.

- Se mantuvieron el stack obligatorio, las cuatro historias requeridas y los tres extras como opcionales.
- Se detectó que publicar todas las filas del CSV tal como vienen no permite cumplir a la vez la unicidad del UPC y las demás reglas del catálogo. El usuario eligió «Publicar los productos válidos y reportar las filas pendientes». Se refinó HU-01 y se verificaron los conteos esperados sobre el archivo, sin ejecutar una importación a PostgreSQL.
- Al revisar la [solución propuesta](prompts/03-proposed-solution-and-refinement.md), el usuario confirmó «El CSV Manda» y pidió registrar el versionado por carga como alternativa futura. Se sustituyó la decisión anterior de no sobrescribir el CRUD; la [decisión de reemplazo](../ADRs/ADR-001-csv-fuente-de-verdad.md) conserva la política de carga parcial auditable.
- Para HU-03 se eligió acceso corto con renovación y el usuario precisó «Una sesión activa por usuario: iniciar otra revoca la anterior». El [ADR de sesión](../ADRs/ADR-002-sesion-jwt-revocable.md) explica las diferencias respecto del PDF.
- Para HU-02, el usuario confirmó que el CRUD infiere la auditoría del usuario autenticado y del reloj UTC, y que solo la carga por lotes escribe los valores del CSV. La solución propuesta usa `DELETE` en lugar de eliminar por `GET`.
- Para HU-04 se eligió autorizar por rol y dejar la [matriz de permisos configurable](../ADRs/ADR-003-autorizacion-por-rol.md) como alternativa futura. Se cerró el refinamiento de las obligatorias; no se generó código de aplicación.

En la [implementación de HU-01](prompts/04-develop-spec-01.md), Copilot desarrolló y probó las migraciones, la vista previa y aplicación del CSV, y el aprovisionamiento local. El usuario pidió «use exact package versions» y «Use .env and .env.example instead of pasting the credentials»; se fijaron las versiones y se dejó la configuración de credenciales fuera del código y de los ejemplos de comandos.

## Prompts del usuario: implementación y verificación

El [registro de prompts](prompts/05-user-prompts.md) reúne las solicitudes en orden. Estas guiaron la continuación del desarrollo y la revisión del frontend:

- «Continue spec 02»
- «Generate migrations with pnpm migration:gen to leave automatic generation to Typeorm»
- «Verify that the developed code complains with NextJS Skill»
- «Apply these refactors and update the /ai/readme.md with user promps»

La revisión contrastó la aplicación con los [estándares del frontend](../.agents/ai-instructions.md#frontend-standars). El refactor separa los componentes del catálogo y mueve los estilos de la interfaz a CSS Modules sin cambiar el flujo de sesión ni el CRUD.