# TASK-004: Implementar autenticación y sesiones revocables en NestJS

**Spec:** [SPEC-003](../specs/SPEC-003.md), AC-1 a AC-7.

**Área:** Backend.

## Alcance

- Documentar en Swagger `POST /auth/login` (JSON con `username` y `password`), `POST /auth/refresh`, `POST /auth/logout` y `GET /auth/session` (consulta protegida del usuario y su rol). El ingreso y la renovación exitosos retornan el JWT de acceso, la credencial opaca de renovación y los datos de expiración al servidor de Next.js. Validar las entradas y devolver un `401` genérico para credenciales de inicio inválidas; comprobar un hash sustituto si la cuenta no existe.
- Emitir acceso HS256 de 15 minutos con identificador de usuario, sesión y rol. Validar firma, algoritmo, expiración y sesión activa en las rutas protegidas; usar `Authorization: Bearer` para el JWT, nunca el cuerpo o un secreto suministrado por el cliente. La API responde `401` sin sesión válida y proporciona un guard de roles que devuelve `403` para un rol no autorizado.
- Mantener en PostgreSQL como máximo una sesión activa por usuario. Guardar identificador de sesión, hash de la credencial de renovación y su vencimiento original de cinco días. Reemplazar atómicamente la sesión al ingresar otra vez; rotar la credencial de renovación de uso único de forma atómica, sin extender la fecha límite. Para renovar, identificar la sesión y comprobar el token opaco; para revocar, admitir la credencial vigente de renovación aunque el acceso haya expirado. Ninguna credencial anterior puede revocar una sesión nueva.
- Configurar y validar el secreto del lado servidor. Evitar guardar o registrar credenciales en claro, valores de autorización o cookies.

## Verificación

- Ingresar con ambas cuentas, comprobar el rol contra la sesión y verificar el mismo `401` ante usuario desconocido y contraseña incorrecta. Una ruta protegida rechaza acceso faltante, expirado o revocado; una ruta de escritura devuelve `403` para manager autenticado.
- Renovar después de vencer el acceso y verificar que solo se acepta una vez la credencial anterior, incluso con renovaciones concurrentes, y que no se renueva al alcanzar el límite original de cinco días.
- Abrir una segunda sesión y comprobar que la primera pierde acceso y renovación de inmediato. Probar ingresos concurrentes y comprobar que queda una sesión activa. Cerrar la sesión activa con acceso vencido y comprobar que deja de ser renovable.
