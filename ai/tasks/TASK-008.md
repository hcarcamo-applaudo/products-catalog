# TASK-008: Aplicar acceso de solo lectura para manager en NestJS

**Spec:** [SPEC-004](../specs/SPEC-004.md), AC-1, AC-3 y AC-4.

**Área:** Backend.

## Alcance

- Aplicar el guard de roles de [TASK-004](TASK-004.md) a las rutas de [TASK-006](TASK-006.md). Permitir lecturas de productos, categorías y subcategorías a `admin` y `manager`. Restringir `POST`, `PUT` y `DELETE` de productos a `admin`.
- Resolver el rol desde la sesión validada; ignorar cualquier afirmación de rol que venga del cuerpo o de encabezados no autenticados. Proteger las rutas por defecto, sin tablas de permisos configurables.

## Verificación

- Con cuentas de ambos roles, obtener el mismo listado y detalle. Con un JWT válido de manager, enviar las tres mutaciones y verificar `403` y estado de catálogo intacto; con admin, verificar que las tres se permiten si la entrada es válida.
- Sin credencial o con sesión expirada o revocada, obtener `401` en consultas y escrituras, sin mutaciones. Un rol no contemplado tampoco obtiene acceso.
