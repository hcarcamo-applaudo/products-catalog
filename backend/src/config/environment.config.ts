import { Exclude, Expose, Transform, plainToInstance } from 'class-transformer';
import type { ClassConstructor } from 'class-transformer';
import { IsInt, IsUrl, Matches, Max, Min, ValidateBy, isFQDN, isIP, validateSync } from 'class-validator';

@Exclude()
export class DatabaseEnvironment {
  @Expose()
  @IsUrl({
    protocols: ['postgres', 'postgresql'],
    require_protocol: true,
    require_valid_protocol: true,
    require_tld: false,
  })
  DATABASE_URL!: string;
}

@Exclude()
export class AppEnvironment extends DatabaseEnvironment {
  @Expose()
  @Matches(/^[!-~]{32,}$/)
  JWT_SECRET!: string;

  @Expose()
  @Transform(({ value }) => typeof value === 'string' && /^[0-9]+$/.test(value) ? Number(value) : NaN)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  @Expose()
  @ValidateBy({
    name: 'isBindHost',
    validator: {
      validate: (value: unknown) => typeof value === 'string'
        && (isIP(value) || isFQDN(value, { require_tld: false, allow_trailing_dot: true })),
    },
  })
  BIND_HOST = '127.0.0.1';
}

export class InvalidEnvironmentError extends Error {}

function validateEnvironment<T extends object>(schema: ClassConstructor<T>, env: NodeJS.ProcessEnv): T {
  const config = plainToInstance(schema, env, { exposeDefaultValues: true });
  const errors = validateSync(config, { validationError: { target: false, value: false } });
  if (errors.length > 0) {
    const variables = errors.map(({ property }) => property).sort().join(', ');
    throw new InvalidEnvironmentError(`Invalid environment variables: ${variables}`);
  }
  return config;
}

export function readDatabaseEnvironment(env: NodeJS.ProcessEnv): DatabaseEnvironment {
  return validateEnvironment(DatabaseEnvironment, env);
}

export function readAppEnvironment(env: NodeJS.ProcessEnv): AppEnvironment {
  return validateEnvironment(AppEnvironment, env);
}
