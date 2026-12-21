# Arquitectura del backend

NestJS organiza el código por funcionalidad. Los controladores HTTP validan y traducen peticiones y respuestas; los servicios coordinan reglas y casos de uso; los repositorios son la frontera con PostgreSQL. TypeORM usa migraciones explícitas, con `synchronize: false`.

SPEC-001 no expone rutas de carga. La capa de entrada del lote es un comando local. Los controladores REST de lectura y escritura quedan para HU-02: consultas con `GET`, altas con `POST`, edición completa con `PUT` y eliminación con `DELETE`. Se protegerán en la API según HU-03 y HU-04.

## ERD

```mermaid
erDiagram
  CATEGORIES ||--o{ SUB_CATEGORIES : clasifica
  SUB_CATEGORIES ||--o{ PRODUCTS : contiene
  CATALOG_SOURCES ||--o{ CATALOG_SOURCE_ROWS : documenta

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
```

La subcategoría se identifica por el par de códigos. El UPC es una cadena de doce dígitos y nunca se convierte a número. La evidencia de origen no depende de la existencia del producto en el catálogo operativo.
