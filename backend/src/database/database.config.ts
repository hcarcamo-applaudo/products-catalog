import { fileURLToPath } from 'node:url';
import type { DataSourceOptions } from 'typeorm';
import { Role, User } from '../accounts/entities/account.entities.js';
import { AuthSession } from '../auth/entities/auth-session.entity.js';
import { Category, Product, SubCategory } from '../catalog/entities/catalog.entities.js';
import type { DatabaseEnvironment } from '../config/environment.config.js';

export function databaseOptions({ DATABASE_URL }: DatabaseEnvironment) {
  return {
    type: 'postgres',
    url: DATABASE_URL,
    entities: [Category, SubCategory, Product, Role, User, AuthSession],
    migrations: [fileURLToPath(new URL('./migrations/*.js', import.meta.url))],
    synchronize: false,
  } satisfies DataSourceOptions;
}
