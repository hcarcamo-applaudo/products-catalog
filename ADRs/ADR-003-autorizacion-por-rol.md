# ADR-003: Autorizar las operaciones del catálogo por rol

**Estado:** Aceptado durante el refinamiento de HU-04.

## Contexto

El catálogo tiene dos perfiles fijos y no permite administrar permisos desde la interfaz. La solución propuesta contemplaba tablas de permisos y de asignación por rol para una posible ampliación.

## Decisión

Cada cuenta tiene un rol. La API permite a `admin` y `manager` consultar productos y clasificaciones; solo `admin` puede crear, editar o eliminar productos. Un rol desconocido no recibe acceso por defecto. Next.js usa el rol verificado para presentar la interfaz, pero no sustituye la comprobación de la API.

No se crean las tablas `permissions` ni `permissions_by_roles` en esta entrega. Si se necesitan permisos configurables o nuevos perfiles con combinaciones de acciones, se podrá añadir una matriz de permisos sin cambiar el objetivo de solo lectura de `manager`.
