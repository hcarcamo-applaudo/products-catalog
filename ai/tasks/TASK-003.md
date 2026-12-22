# TASK-003: Aprovisionar las cuentas iniciales de prueba

**Spec:** [SPEC-001](../specs/SPEC-001.md), AC-4 y AC-5.

**Área:** Backend.

## Alcance

- Crear las migraciones de `users` y `roles`, con nombre de usuario y nombre de rol únicos y una clave foránea de usuario a rol obligatoria. Incluir en el procedimiento local el aprovisionamiento idempotente de `admin@prueba.local` y `manager@prueba.local` con roles `admin` y `manager`.
- Usar credenciales locales de prueba y almacenar solo hashes Argon2id, compatibles con [SPEC-003](../specs/SPEC-003.md). No registrar contraseñas ni hashes ni sobrescribir cuentas existentes al repetir la carga.
- Documentar cómo inicializar las cuentas y probar el acceso sin publicar secretos de la aplicación.

## Verificación

- Ejecutar la inicialización dos veces en una base limpia. Debe haber exactamente dos cuentas previstas, con sus roles correctos, y sin contraseñas legibles.
- Verificar las contraseñas de prueba con Argon2id. Cuando esté disponible el inicio de sesión de HU-03, confirmar que ambas cuentas pueden entrar y reciben el rol correcto.
