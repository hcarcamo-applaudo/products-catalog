import { hash } from '@node-rs/argon2';
import { Exclude, Expose, plainToInstance } from 'class-transformer';
import { IsEmail, Matches, MaxLength, validateSync } from 'class-validator';
import { ROLES } from '../../auth/constants/role.constants.js';
import { InvalidEnvironmentError } from '../../config/environment.config.js';
import { passwordMaxLength, usernameMaxLength } from '../constants/account.constants.js';
import { DemoUsersRepository } from '../repositories/demo-users.repository.js';

@Exclude()
class DemoAccountSettings {
  @Expose()
  @IsEmail()
  @MaxLength(usernameMaxLength)
  SEED_ADMIN_USERNAME!: string;

  @Expose()
  @Matches(/\S/)
  @MaxLength(passwordMaxLength)
  SEED_ADMIN_PASSWORD!: string;

  @Expose()
  @IsEmail()
  @MaxLength(usernameMaxLength)
  SEED_MANAGER_USERNAME!: string;

  @Expose()
  @Matches(/\S/)
  @MaxLength(passwordMaxLength)
  SEED_MANAGER_PASSWORD!: string;
}

export function demoAccountSettings(env: NodeJS.ProcessEnv) {
  if (env.NODE_ENV === 'production') {
    throw new InvalidEnvironmentError('Demo accounts cannot be provisioned in production');
  }
  const settings = plainToInstance(DemoAccountSettings, {
    SEED_ADMIN_USERNAME: env.SEED_ADMIN_USERNAME,
    SEED_ADMIN_PASSWORD: env.SEED_ADMIN_PASSWORD,
    SEED_MANAGER_USERNAME: env.SEED_MANAGER_USERNAME,
    SEED_MANAGER_PASSWORD: env.SEED_MANAGER_PASSWORD,
  });
  const errors = validateSync(settings);
  if (errors.length > 0) {
    throw new InvalidEnvironmentError(`Invalid demo account settings: ${errors.map(({ property }) => property).join(', ')}`);
  }
  if (settings.SEED_ADMIN_USERNAME.toLowerCase() === settings.SEED_MANAGER_USERNAME.toLowerCase()) {
    throw new InvalidEnvironmentError('Demo accounts must have distinct usernames');
  }
  return settings;
}

export class DemoUsersService {
  constructor(private readonly repository: DemoUsersRepository) { }

  async seed(settings: DemoAccountSettings) {
    const accounts = [
      { role: ROLES.ADMIN, username: settings.SEED_ADMIN_USERNAME, password: settings.SEED_ADMIN_PASSWORD },
      { role: ROLES.MANAGER, username: settings.SEED_MANAGER_USERNAME, password: settings.SEED_MANAGER_PASSWORD },
    ];
    const entries = await Promise.all(accounts.map(async ({ role, username, password }) => ({
      role,
      username,
      passwordHash: await hash(password),
    })));
    return this.repository.seed(entries);
  }
}
