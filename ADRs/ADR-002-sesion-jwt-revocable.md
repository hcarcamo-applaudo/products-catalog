# ADR-002: Sesión JWT renovable con una sesión activa por usuario

**Estado:** Aceptado durante el refinamiento de HU-03.

## Contexto

El catálogo debe mantener la sesión entre recargas, sin exponer la clave de firma ni mantener tokens válidos indefinidamente. El usuario confirmó que iniciar sesión desde otro dispositivo debe invalidar la sesión anterior.

## Decisión

- NestJS emite un JWT HS256 de acceso de 15 minutos y un token opaco de renovación rotativo, con vencimiento absoluto de 5 días desde el ingreso. El secreto de firma es exclusivo de la API. NestJS valida tanto el JWT como su sesión activa en las peticiones protegidas.
- Se mantiene una sesión activa por usuario. El servidor conserva el identificador de sesión, el hash de la credencial de renovación y el vencimiento; no almacena tokens en claro. Un nuevo ingreso reemplaza la sesión anterior de forma atómica. Cerrar sesión la revoca de inmediato.
- Next.js guarda las credenciales en cookies `HttpOnly` de mismo origen y envía el JWT a NestJS como `Authorization: Bearer`. El navegador no recibe tokens en JSON ni los guarda en `localStorage`. Las escrituras desde el navegador comprueban su origen; en despliegue se usa HTTPS y cookies `Secure`.
- El ingreso usa `POST` con credenciales en JSON; las contraseñas se guardan mediante Argon2id. Las credenciales inválidas reciben una respuesta genérica.

## Alternativa descartada

Un JWT único de 24 horas con lista de sesiones activas reduce el número de operaciones, pero una credencial de acceso filtrada puede usarse durante más tiempo. La alternativa elegida añade una operación de renovación y una comprobación de sesión para acortar la exposición y permitir revocación inmediata.
