# Catálogo de productos UPC

Backend NestJS con PostgreSQL y migraciones TypeORM. Consulta el [ERD y la arquitectura](backend/docs/ARCHITECTURE.md). La API del catálogo y el frontend Next.js se implementarán en historias posteriores.

## Entorno local

Requiere Node.js 22 (con `nvm`, ejecuta `nvm use`), pnpm y Docker Compose.

```sh
cp .env.example .env
docker compose up -d db --wait
pnpm --dir backend install --frozen-lockfile
pnpm --dir backend build
pnpm --dir backend db:migrate
pnpm --dir backend start
```

El servidor escucha en `127.0.0.1:3000` por defecto. Si el puerto de PostgreSQL está ocupado, ajusta `POSTGRES_PORT` y `DATABASE_URL` en el archivo local `.env`. No se versiona ese archivo.

## Pruebas

Usa una base local de pruebas con permiso para crear esquemas. Cada suite crea y elimina su propio esquema; no apuntes a una base de producción.

```sh
TEST_DATABASE_URL='postgresql://prueba:prueba123@localhost:5432/productos_upc' pnpm --dir backend test:coverage
```
