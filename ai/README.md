# Uso de IA

Se usó GitHub Copilot en VS Code para contrastar la prueba técnica con el repositorio y el CSV, refinar las historias e implementar y verificar sus tareas. El [plan de entrega](plans/plan.md) registra las cuatro historias obligatorias como terminadas y mantiene las tres opcionales en borrador. La [guía principal](../README.md) explica cómo ejecutar la aplicación.

## Refinamiento y decisiones

El [prompt de refinamiento](prompts/02-project-refinement.md) y la [solución propuesta](prompts/03-proposed-solution-and-refinement.md) documentan el punto de partida.

- Se mantuvieron el stack obligatorio, las cuatro historias requeridas y los tres extras como opcionales.
- Se detectó que publicar todas las filas del CSV tal como vienen no permite cumplir a la vez la unicidad del UPC y las demás reglas del catálogo. El usuario eligió «Publicar los productos válidos y reportar las filas pendientes». Se refinó HU-01 y se verificaron los conteos esperados sobre el archivo, sin ejecutar una importación a PostgreSQL.
- Al revisar la [solución propuesta](prompts/03-proposed-solution-and-refinement.md), el usuario confirmó «El CSV Manda» y pidió registrar el versionado por carga como alternativa futura. Se sustituyó la decisión anterior de no sobrescribir el CRUD; la [decisión de reemplazo](../ADRs/ADR-001-csv-fuente-de-verdad.md) conserva la política de carga parcial auditable.
- Para HU-03 se eligió acceso corto con renovación y el usuario precisó «Una sesión activa por usuario: iniciar otra revoca la anterior». El [ADR de sesión](../ADRs/ADR-002-sesion-jwt-revocable.md) explica las diferencias respecto del PDF.
- Para HU-02, el usuario confirmó que el CRUD infiere la auditoría del usuario autenticado y del reloj UTC, y que solo la carga por lotes escribe los valores del CSV. La solución propuesta usa `DELETE` en lugar de eliminar por `GET`.
- Para HU-04 se eligió autorizar por rol y dejar la [matriz de permisos configurable](../ADRs/ADR-003-autorizacion-por-rol.md) como alternativa futura. Estas decisiones se tomaron antes de implementar la aplicación.

## Implementación

- [HU-01 — Carga del catálogo](specs/SPEC-001.md): se implementaron las migraciones, la vista previa y la aplicación transaccional del CSV, y el aprovisionamiento local de cuentas de prueba. En la carga sobre PostgreSQL se verificaron 107 productos elegibles de 120 filas, con 1 duplicado exacto y 12 filas pendientes.
- [HU-03 — Sesión](specs/SPEC-003.md): se implementaron el ingreso, la renovación y la revocación en la API y Next.js. Las pruebas de navegador verificaron las cookies `HttpOnly` y que un nuevo ingreso invalida la sesión anterior.
- [HU-02 — Gestión del catálogo](specs/SPEC-002.md): se implementaron listado, detalle y CRUD con auditoría UTC controlada por el servidor, y confirmación antes de eliminar.
- [HU-04 — Acceso de solo lectura](specs/SPEC-004.md): se verificó que `manager` ve los mismos datos que `admin` sin acceder a los formularios de escritura, incluso por URL directa. La API también rechaza las mutaciones de `manager` con `403`.

## Prompts del usuario: implementación y verificación

El [registro de prompts](prompts/05-user-prompts.md) reúne las solicitudes en orden. Durante la [implementación de HU-01](prompts/04-develop-spec-01.md), el usuario pidió «use exact package versions» y «Use .env and .env.example instead of pasting the credentials». Se fijaron las versiones y se mantuvieron las credenciales fuera del código y de los ejemplos de comandos. Estas solicitudes guiaron la continuación:

- «Continue spec 02»
- «Generate migrations with pnpm migration:gen to leave automatic generation to Typeorm»
- «Verify that the developed code complains with NextJS Skill»
- «Apply these refactors and update the /ai/readme.md with user promps»

## Refactors y validación

- **Frontend:** se contrastó Next.js con los [estándares del proyecto](../.agents/ai-instructions.md#frontend-standars), se separaron los componentes en archivos individuales y se trasladaron los estilos de la interfaz a CSS Modules. Para desarrollo local, se aceptan `localhost` y `127.0.0.1` con el mismo protocolo y puerto.
- **Backend:** se organizaron los módulos por capas y se separaron productos y categorías en módulos independientes. Los DTO de entrada descartan propiedades no declaradas sin dejar de validar las declaradas. Swagger documenta cada operación con ejemplos de errores, y el filtro de TypeORM responde `404` sin exponer detalles internos. La [arquitectura del backend](../backend/docs/ARCHITECTURE.md) describe el resultado.
- **Últimas verificaciones registradas:** 20 pruebas de backend con 98,49 % de cobertura de líneas y sin cambios de esquema detectados por TypeORM; compilación de producción de Next.js y 6 pruebas de Playwright aprobadas. El mínimo de 90 % de cobertura de frontend sigue sin verificarse.