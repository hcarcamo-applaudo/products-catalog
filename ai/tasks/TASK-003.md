# TASK-003: Aprovisionar las cuentas iniciales de prueba

**Spec:** [SPEC-001](../specs/SPEC-001.md), AC-4 y AC-5.

**Área:** Backend.

## Alcance

- Incluir en el procedimiento local de inicialización el aprovisionamiento idempotente de `admin@prueba.local` y `manager@prueba.local`, con cuenta única por usuario y los roles `admin` y `manager`.
- Usar credenciales locales de prueba y almacenar solo hashes, con el mismo mecanismo de verificación que se acuerde en [SPEC-003](../specs/SPEC-003.md) antes de implementar. No registrar contraseñas ni hashes ni sobrescribir cuentas existentes al repetir la carga.
- Documentar cómo inicializar las cuentas y probar el acceso sin publicar secretos de la aplicación.

## Verificación

- Ejecutar la inicialización dos veces en una base limpia. Debe haber exactamente dos cuentas previstas, con sus roles correctos, y sin contraseñas legibles.
- Verificar las contraseñas de prueba con el mecanismo de comprobación acordado. Cuando esté disponible el inicio de sesión de HU-03, confirmar que ambas cuentas pueden entrar y reciben el rol correcto.
