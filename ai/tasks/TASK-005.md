# TASK-005: Integrar el ingreso y la sesión de navegador en Next.js

**Spec:** [SPEC-003](../specs/SPEC-003.md), AC-1 a AC-7.

**Área:** Frontend.

## Alcance

- Implementar la pantalla de ingreso y el cierre de sesión. Las rutas del navegador se comunican con Next.js en el mismo origen; Next.js llama al servicio NestJS y envía el JWT en `Authorization: Bearer` para las rutas protegidas.
- Guardar las credenciales de acceso y renovación en cookies `HttpOnly`, `SameSite` y `Secure` en HTTPS, alineadas con los vencimientos del servidor. Validar el origen en operaciones de escritura, ingreso, renovación y salida. No devolver tokens al JavaScript ni usar almacenamiento persistente accesible a scripts, `X-Jwt-Secret` o CORS abierto.
- Restaurar el usuario y rol verificados al recargar. Si el acceso expira, intentar una sola renovación por flujo de peticiones y actualizar cookies antes de recuperar acceso; no renovar ante un `403`. Evitar que peticiones concurrentes disparen renovaciones redundantes. Si el servidor confirma vencimiento o revocación, limpiar la sesión y volver a ingreso.
- En logout, solicitar revocación antes de confirmar que cerró la sesión y eliminar las cookies. Distinguir una revocación fallida por conectividad de una sesión ya revocada.

## Verificación

- Ingresar, recargar la página y seguir en el catálogo con el rol correcto. Verificar que las respuestas al navegador no contienen credenciales de sesión, que las cookies no son legibles desde scripts y que se rechaza una mutación desde otro origen.
- Agotar el acceso y comprobar que se renueva sin pedir contraseña. Tras cinco días, al cerrar sesión o al ingresar desde otro dispositivo, el navegador anterior vuelve a ingreso y no recupera acceso. Un `403` no provoca renovaciones ni oculta la denegación.
