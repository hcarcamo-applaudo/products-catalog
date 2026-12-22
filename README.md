# Catálogo de productos UPC

Catálogo NestJS y Next.js con PostgreSQL y migraciones TypeORM. Consulta el [ERD y la arquitectura](backend/docs/ARCHITECTURE.md).

## Entorno local

Requiere Node.js 22 (con `nvm`, ejecuta `nvm use`), pnpm y Docker Compose.

```sh
cp .env.example .env
docker compose up -d db --wait
pnpm --dir backend install --frozen-lockfile
pnpm --dir backend build
pnpm --dir backend db:migrate
```

Si el puerto de PostgreSQL está ocupado, ajusta `POSTGRES_PORT` y `DATABASE_URL` en el archivo local `.env`. No se versiona ese archivo. Para iniciar el servidor ejecuta `pnpm --dir backend start`; escucha en `127.0.0.1:3000` por defecto.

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

El primer comando solo muestra la conciliación y las altas, cambios y bajas previstas. El segundo las aplica en una transacción. Ambos leen por defecto `data/productos.csv`; para usar otro archivo, agrega `--file /ruta/archivo.csv`.

En una base vacía, el CSV entregado debe conciliar 120 filas: 107 productos elegibles, 1 duplicado exacto y 12 pendientes, con 6 categorías y 19 subcategorías. Las posiciones de filas del reporte se cuentan desde 1 después del encabezado. Se conserva la evidencia de todas las filas al aplicar. **Reaplicar, incluso el mismo archivo, revierte las modificaciones del catálogo que no coincidan con el CSV y elimina los productos sin una fila elegible.** No se eliminan clasificaciones existentes. No hay un endpoint de carga.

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

## Pruebas

Configura `TEST_DATABASE_URL` en el archivo local `.env` con una base de pruebas con permiso para crear esquemas. Cada suite crea y elimina su propio esquema; no apuntes a una base de producción.

```sh
pnpm --dir backend test:coverage
```

Para las pruebas de navegador, instala Chromium con `pnpm --dir frontend exec playwright install chromium` y usa una instancia local de prueba con la API y Next.js levantados, migraciones aplicadas, el CSV importado con `--apply` y cuentas de prueba aprovisionadas a partir de `.env`. Las pruebas escriben en el catálogo; no las ejecutes contra una instancia compartida. Ejecuta `pnpm --dir frontend test:e2e`. Puedes usar un navegador compatible instalado indicando el canal en `PLAYWRIGHT_CHANNEL`.
