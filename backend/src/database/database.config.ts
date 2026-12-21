import { plainToInstance } from 'class-transformer';
import { IsInt, IsUrl, Max, Min, validateSync } from 'class-validator';
import type { DataSourceOptions } from 'typeorm';
import { Category, Product, SubCategory } from '../catalog/catalog.entities.js';
import { Role, User } from '../accounts/account.entities.js';
import { CreateCatalog1760000000000 } from './migrations/1760000000000-create-catalog.js';
import { CreateAccounts1760000001000 } from './migrations/1760000001000-create-accounts.js';

class Environment {
  @IsUrl({
    protocols: ['postgres', 'postgresql'],
    require_protocol: true,
    require_valid_protocol: true,
    require_tld: false,
  })
  DATABASE_URL!: string;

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
  });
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
    entities: [Category, SubCategory, Product, Role, User],
    migrations: [CreateCatalog1760000000000, CreateAccounts1760000001000],
    synchronize: false,
  } satisfies DataSourceOptions;
}
