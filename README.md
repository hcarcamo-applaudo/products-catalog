# Catálogo de productos UPC

Catálogo NestJS y Next.js con PostgreSQL y migraciones TypeORM. Consulta el [ERD y la arquitectura](backend/docs/ARCHITECTURE.md).

## Inicio con Docker Compose

Requiere Docker con Docker Compose. No necesitas instalar Node.js ni pnpm en el host. Si aún no tienes un archivo `.env`, créalo a partir de [`.env.example`](.env.example):

```sh
cp .env.example .env
```

Completa estas variables en `.env` sin copiar sus valores al repositorio:

- `JWT_SECRET`: genera un secreto con `openssl rand -base64 32`.
- `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD`: usa las contraseñas de prueba del enunciado. Los nombres de usuario ya están en el archivo de ejemplo.
- `DOCKER_DATABASE_URL`: usa las mismas credenciales y base que en `POSTGRES_USER`, `POSTGRES_PASSWORD` y `POSTGRES_DB`, con el host y puerto internos `db:5432`. `DATABASE_URL` se usa para los comandos ejecutados desde el host, no dentro de Compose. Si ya tenías un `.env`, consérvalo y agrega las variables que falten.

```sh
docker compose up --build -d --wait
```

El servicio `bootstrap` espera a PostgreSQL, aplica las migraciones, crea las cuentas de prueba que falten e importa [`productos-corregido.csv`](data/productos-corregido.csv) solo si la base no registra una importación previa. NestJS no arranca si falla la inicialización; Next.js espera a que responda la API.

Abre [la pantalla de ingreso](http://localhost:3001) o consulta [Swagger](http://localhost:3000/docs). Si cambias `FRONTEND_PORT`, ajusta también `APP_ORIGIN`. Si cambias `POSTGRES_PORT`, ajusta `DATABASE_URL` para las conexiones desde el host; `DOCKER_DATABASE_URL` sigue usando el puerto interno `5432`.

Usa `docker compose ps -a` para verificar el estado: `bootstrap` debe aparecer como `Exited (0)` si terminó correctamente. Si falla, consulta `docker compose logs bootstrap`. Para detener el entorno sin borrar PostgreSQL, usa `docker compose down`; el volumen conserva los datos y el siguiente arranque no reemplaza el catálogo.

## Desarrollo desde el host

Si prefieres ejecutar las aplicaciones fuera de Docker, configura `.env` como se indica arriba. Requiere Node.js 22 (con `nvm`, ejecuta `nvm use`), pnpm y Docker Compose para PostgreSQL.

```sh
docker compose up -d db --wait
pnpm --dir backend install --frozen-lockfile
pnpm --dir backend build
pnpm --dir backend db:migrate
```

Si el puerto de PostgreSQL está ocupado, ajusta `POSTGRES_PORT` y `DATABASE_URL` en el archivo local `.env`. No se versiona ese archivo. Para iniciar el servidor ejecuta `pnpm --dir backend start`; escucha en `127.0.0.1:3000` por defecto.

Al iniciar, la API valida `DATABASE_URL` (URL de PostgreSQL), `JWT_SECRET` (al menos 32 caracteres ASCII imprimibles sin espacios), `PORT` (entero decimal entre 1 y 65535) y `BIND_HOST` (IP o nombre de host, sin puerto ni protocolo). Si alguna variable no es válida, la API no arranca y el mensaje muestra solo los nombres de las variables incorrectas. Los dos últimos ajustes son opcionales y no controlan los puertos publicados por Compose.

Después de cambiar una entidad, genera la migración contra una base local con las migraciones existentes aplicadas:

```sh
pnpm --dir backend migration:gen src/database/migrations/NombreDelCambio
```

Revisa el SQL generado y vuelve a compilar antes de aplicarlo. El `DataSource` descubre las migraciones compiladas automáticamente.

## Carga del catálogo

Después de compilar y aplicar las migraciones:

```sh
pnpm --dir backend catalog:import
pnpm --dir backend catalog:import --apply
```

El primer comando solo muestra la conciliación y las altas, cambios y bajas previstas. El segundo las aplica en una transacción. Ambos leen por defecto `data/productos-corregido.csv`; para usar otro archivo, agrega `--file /ruta/archivo.csv`. El modo `--seed` aplica la carga solo la primera vez, incluso si después se eliminan todos los productos.

El CSV corregido concilia 120 filas, con 108 productos elegibles, 1 duplicado exacto y 11 pendientes. El CSV original (`data/productos.csv`) tiene 107 productos elegibles y 12 pendientes. Ambos producen 6 categorías y 19 subcategorías. Las posiciones de filas del reporte se cuentan desde 1 después del encabezado. Se conserva la evidencia de todas las filas al aplicar. **Reaplicar con `--apply`, incluso el mismo archivo, revierte las modificaciones del catálogo que no coincidan con el CSV y elimina los productos sin una fila elegible.** No se eliminan clasificaciones existentes. No hay un endpoint de carga.

## Cuentas de prueba

Para completar la inicialización local, deja los nombres de usuario definidos en `.env.example` y coloca las contraseñas de prueba indicadas en el enunciado en `SEED_ADMIN_PASSWORD` y `SEED_MANAGER_PASSWORD` dentro de `.env`. No las pegues en comandos ni subas ese archivo al repositorio.

```sh
pnpm --dir backend db:seed
```

El comando informa cuántas cuentas creó o dejó intactas; no sobrescribe contraseñas en ejecuciones posteriores y está deshabilitado en producción. Configura también `JWT_SECRET` en `.env` antes de iniciar la API (genera uno con `openssl rand -base64 32`). El contrato de ingreso, renovación y revocación se puede consultar en `/docs`.

## Frontend

Con la API iniciada, ejecuta:

```sh
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend dev
```

Abre `http://localhost:3001` o `http://127.0.0.1:3001`. Para un `APP_ORIGIN` local con cualquiera de esos dos hosts, se acepta también el otro con el mismo protocolo y puerto. Para otros hosts se exige el origen exacto. Si cambias el origen de la API o del navegador, actualiza `API_ORIGIN` y `APP_ORIGIN` en `.env`. Next.js gestiona las cookies y no publica el secreto de firma ni los tokens.

En `/products` puedes consultar el catálogo y abrir el detalle con la auditoría en UTC. Como `manager`, puedes consultar los mismos datos que `admin`, pero no tienes acceso a formularios ni a acciones de escritura. Inicia sesión como `admin` para crear o editar productos desde el formulario, o para eliminarlos desde su detalle. Los selectores usan las clasificaciones del catálogo cargado y los cambios en la auditoría los registra la API.

Las rutas inexistentes y los productos que ya no existen muestran una página de no encontrado. Si entras a una ruta protegida sin una sesión válida, se te envía a `/login`; si ya iniciaste sesión pero tu rol no permite abrir la página, verás «Acceso restringido» sin cerrar la sesión.

El catálogo usa TanStack Table para mostrar 25 productos por página. La barra inferior muestra el total y permite avanzar, retroceder o escribir el número de página al que quieres saltar.

### Paginación de la API

Ejemplo: `GET /products?page=2&pageSize=25`. La ruta requiere un token Bearer y admite los siguientes parámetros opcionales:

| Parámetro | Valor predeterminado | Descripción |
| --- | --- | --- |
| `page` | `1` | Número de página, empezando en 1. |
| `pageSize` | `25` | Cantidad de productos por página, de 1 a 100. |
| `upcCode` | Sin filtro | UPC exacto de 12 dígitos. |

La respuesta ahora es `{ items, total, page, pageSize }` en lugar de un arreglo. `items` contiene solo los productos de la página solicitada, ordenados por ID; `total` cuenta todos los productos que coinciden con el filtro, antes de paginar. Si la página está fuera del rango disponible, la API devuelve `200` con `items: []`. Los parámetros inválidos devuelven `400`. Consulta el contrato en [Swagger](http://localhost:3000/docs).

## Pruebas

Configura `TEST_DATABASE_URL` en el archivo local `.env` con una base de pruebas con permiso para crear esquemas. Cada suite crea y elimina su propio esquema; no apuntes a una base de producción.

```sh
pnpm --dir backend test:coverage
```

Para las pruebas de navegador, instala Chromium con `pnpm --dir frontend exec playwright install chromium` y usa una instancia local de prueba con la API y Next.js levantados, migraciones aplicadas, el CSV importado con `--apply` y cuentas de prueba aprovisionadas a partir de `.env`. Las pruebas escriben en el catálogo; no las ejecutes contra una instancia compartida. Ejecuta `pnpm --dir frontend test:e2e`. Puedes usar un navegador compatible instalado indicando el canal en `PLAYWRIGHT_CHANNEL`.
