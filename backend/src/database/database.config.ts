import { Exclude, Expose, plainToInstance } from 'class-transformer';
import { IsInt, IsUrl, Max, Min, validateSync } from 'class-validator';
import type { DataSourceOptions } from 'typeorm';
import { Role, User } from '../accounts/entities/account.entities.js';
import { AuthSession } from '../auth/entities/auth-session.entity.js';
import { Category, Product, SubCategory } from '../catalog/entities/catalog.entities.js';

@Exclude()
class Environment {
  @Expose()
  @IsUrl({
    protocols: ['postgres', 'postgresql'],
    require_protocol: true,
    require_valid_protocol: true,
    require_tld: false,
  })
  DATABASE_URL!: string;

  @Expose()
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;
}

export class InvalidEnvironmentError extends Error {}

export function readEnvironment(env: NodeJS.ProcessEnv): Environment {
  const config = plainToInstance(Environment, {
    DATABASE_URL: env.DATABASE_URL,
    ...(env.PORT === undefined ? {} : { PORT: Number(env.PORT) }),
  }, { exposeDefaultValues: true });
  const errors = validateSync(config);
  if (errors.length > 0) {
    throw new InvalidEnvironmentError(`Invalid environment variables: ${errors.map(({ property }) => property).join(', ')}`);
  }
  return config;
}

export function databaseOptions(env: NodeJS.ProcessEnv) {
  return {
    type: 'postgres',
    url: readEnvironment(env).DATABASE_URL,
    entities: [Category, SubCategory, Product, Role, User, AuthSession],
    migrations: [fileURLToPath(new URL('./migrations/*.js', import.meta.url))],
    synchronize: false,
  } satisfies DataSourceOptions;
}
import { fileURLToPath } from 'node:url';
