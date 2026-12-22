# SPEC-003: Acceder al catálogo con una sesión autenticada

Referencia: HU-03 (obligatoria).

## Historia de usuario

Como responsable del catálogo, quiero que solo las personas autenticadas accedan a los productos y a sus clasificaciones, para proteger la información del negocio.

## Escenarios y criterios de aceptación

1. **AC-1.** Dadas credenciales válidas, puedo iniciar sesión, acceder al catálogo y recibir los permisos correspondientes a mi cuenta.
2. **AC-2.** Si el usuario no existe o la contraseña es incorrecta, se rechaza el acceso con el mismo mensaje, sin indicar si existe la cuenta.
3. **AC-3.** Si intento leer o modificar datos protegidos sin una sesión válida, se rechaza la solicitud. Si la sesión es válida pero el rol no autoriza una escritura, se rechaza por falta de permisos.
4. **AC-4.** Al recargar la página o al vencer el acceso de 15 minutos, sigo en el catálogo sin volver a ingresar mis credenciales si la sesión puede renovarse. A los cinco días del ingreso, la sesión vence y se solicita autenticación de nuevo aunque se haya renovado antes.
5. **AC-5.** Al cerrar sesión correctamente, regreso a la pantalla de ingreso. La sesión anterior deja de permitir consultas, escrituras y renovaciones inmediatamente, aunque su credencial de acceso aún no haya vencido.
6. **AC-6.** Al iniciar sesión en otro navegador o dispositivo, el anterior pierde el acceso y no puede renovar la sesión. Ante dos ingresos válidos concurrentes, queda como máximo una sesión activa.
7. **AC-7.** Después de una renovación exitosa, la credencial de renovación anterior ya no permite emitir acceso. Si una sesión no se puede renovar porque venció o fue revocada, regreso a la pantalla de ingreso.

## Requisitos no funcionales

- Las contraseñas no deben ser recuperables desde la base ni viajar en URLs. Los secretos de firma no se exponen ni se aceptan del cliente.
- Las credenciales de sesión se protegen del acceso mediante scripts de la página y del envío de operaciones desde otros orígenes. El mecanismo se registra en el [ADR-002](../../ADRs/ADR-002-sesion-jwt-revocable.md).
- Las credenciales, secretos y tokens no deben aparecer en registros de aplicación ni en archivos versionados.

## Tareas

- [TASK-004](../tasks/TASK-004.md): autenticación, renovación y revocación en la API.
- [TASK-005](../tasks/TASK-005.md): ingreso y gestión de la sesión en el navegador.
