# Arquitectura del backend

NestJS organiza el código por funcionalidad. Los controladores HTTP validan y traducen peticiones y respuestas; los servicios coordinan reglas y casos de uso; los repositorios son la frontera con PostgreSQL. TypeORM usa migraciones explícitas, con `synchronize: false`.

Cada funcionalidad mantiene la declaración de su módulo en la raíz. Sus archivos se agrupan en `dtos/`, `entities/`, `repositories/`, `services/`, `controllers/`, `providers/`, `constants/` y `guards/` solo cuando existe código para esa capa. La configuración de infraestructura y las migraciones permanecen en `database/`.

Los DTO exportados se definen en archivos individuales. Los DTO de entrada usan `@Exclude()` y `@Expose()` para descartar propiedades no declaradas antes de validar. Ni el rol de la sesión ni la auditoría se pueden suministrar desde el cliente. El parser y el comando de importación viven en `catalog/utils/`; el comando público sigue siendo `pnpm --dir backend catalog:import`.

En las peticiones, la descripción admite hasta 255 caracteres, el código de categoría hasta 3, el de subcategoría hasta 7 y el nombre de usuario hasta 100. El UPC sigue exigiendo exactamente 12 dígitos. Swagger publica estos límites; la validación de entrada no cambia el esquema de la base de datos.

El módulo de entorno valida `DATABASE_URL`, `JWT_SECRET`, `PORT` y `BIND_HOST` antes de que la API conecte a PostgreSQL o abra el puerto. Los errores enumeran las variables inválidas sin mostrar sus valores. Las herramientas de base de datos validan su propia configuración sin exigir `JWT_SECRET`.

La carga es un comando local sin ruta HTTP. El catálogo REST usa `GET` para consultas, `POST` para altas, `PUT` para edición completa y `DELETE` para eliminar. La API exige Bearer para todas las rutas del catálogo y restringe las escrituras a `admin`.

`ProductsModule` gestiona `/products` y `CategoriesModule` gestiona `/categories` y `/categories/:categoryCode/subcategories`. Cada módulo tiene su propio controlador, servicio y repositorio. Las entidades relacionadas de TypeORM se mantienen en `catalog/entities/` y también las usa el importador CSV, que no registra rutas.

Swagger documenta cada operación y sus errores públicos con ejemplos en `/docs`, `/docs-json` y `/docs-yaml`. Un `EntityNotFoundError` de TypeORM se traduce a `404` sin exponer la entidad ni los criterios de búsqueda. Los fallos inesperados conservan un identificador de incidencia.

## ERD

```mermaid
erDiagram
  CATEGORIES ||--o{ SUB_CATEGORIES : clasifica
  SUB_CATEGORIES ||--o{ PRODUCTS : contiene
  CATALOG_SOURCES ||--o{ CATALOG_SOURCE_ROWS : documenta
  ROLES ||--o{ USERS : autoriza
  USERS ||--o| AUTH_SESSIONS : inicia

  CATEGORIES {
    text code PK
  }
  SUB_CATEGORIES {
    text category_code PK,FK
    text code PK
  }
  PRODUCTS {
    bigint product_id PK
    text upc_code UK
    text upc_description
    text category_code FK
    text sub_category_code FK
    timestamptz created_date
    timestamptz modified_date
    text created_by
    text modified_by
  }
  CATALOG_SOURCES {
    text sha256 PK
  }
  CATALOG_SOURCE_ROWS {
    text source_sha256 PK,FK
    integer row_number PK
    bytea original_content
    text outcome
    text_array reasons
    text source_id
    text upc_code
  }
  ROLES {
    integer role_id PK
    text role_name UK
  }
  USERS {
    integer user_id PK
    text username UK
    text password_hash
    integer role_id FK
  }
  AUTH_SESSIONS {
    uuid id PK
    integer user_id FK,UK
    text refresh_hash UK
    timestamptz expires_at
  }
```

La subcategoría se identifica por el par de códigos. El UPC es una cadena de doce dígitos y nunca se convierte a número. La evidencia de origen no depende de la existencia del producto en el catálogo operativo.

## Lote CSV

El comando valida argumentos y lee el archivo. El servicio concilia los candidatos elegibles con los productos actuales y el repositorio ejecuta las consultas. La vista previa solo lee; `--apply` recalcula la diferencia bajo un bloqueo que serializa las escrituras de catálogo y aplica tanto el reemplazo como la evidencia en una sola transacción. Las consultas normales pueden seguir leyendo el último estado confirmado.

## Aprovisionamiento local

El comando de cuentas de prueba lee la configuración de entorno. El servicio valida la configuración y genera hashes Argon2id; el repositorio inserta cuentas y roles en una transacción sin reemplazar registros existentes. El hash no se selecciona en consultas ordinarias.

La API comprueba el Bearer y la vigencia de su sesión persistida en cada operación. El rol procede de la cuenta actual. Las [funciones auxiliares de `auth`](../src/auth/utils/refresh-token.ts) generan tokens de renovación de 32 bytes aleatorios codificados en base64url y calculan el hash SHA-256 que se almacena. La renovación reemplaza el hash en una sola sentencia condicional y no cambia la fecha límite.
