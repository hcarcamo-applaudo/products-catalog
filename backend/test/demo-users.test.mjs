import { randomBytes } from 'node:crypto';
import { verify } from '@node-rs/argon2';
import { expect, test } from 'vitest';
import { User } from '../dist/accounts/entities/account.entities.js';
import { DemoUsersRepository } from '../dist/accounts/repositories/demo-users.repository.js';
import { DemoUsersService, demoAccountSettings } from '../dist/accounts/services/demo-users.service.js';
import { createTestDatabase } from './postgres.mjs';

const validEnv = {
  SEED_ADMIN_USERNAME: 'admin@example.test',
  SEED_ADMIN_PASSWORD: randomBytes(16).toString('hex'),
  SEED_MANAGER_USERNAME: 'manager@example.test',
  SEED_MANAGER_PASSWORD: randomBytes(16).toString('hex'),
};

test('refuses demo provisioning in production and reports invalid variables without their values', () => {
  expect(() => demoAccountSettings({ ...validEnv, NODE_ENV: 'production' })).toThrow('production');
  expect(() => demoAccountSettings({ ...validEnv, SEED_MANAGER_USERNAME: 'not-an-email', SEED_ADMIN_PASSWORD: ' ' }))
    .toThrow('Invalid demo account settings: SEED_ADMIN_PASSWORD, SEED_MANAGER_USERNAME');
  expect(() => demoAccountSettings({ ...validEnv, SEED_ADMIN_USERNAME: `${'a'.repeat(64)}@${'b'.repeat(31)}.test` }))
    .toThrow('Invalid demo account settings: SEED_ADMIN_USERNAME');
  expect(() => demoAccountSettings({ ...validEnv, SEED_MANAGER_USERNAME: validEnv.SEED_ADMIN_USERNAME.toUpperCase() }))
    .toThrow('distinct usernames');
});

test('provisions roles and Argon2id hashes without returning or overwriting them on reruns', async () => {
  const { db, close } = await createTestDatabase();
  try {
    const users = db.getRepository(User);
    const service = new DemoUsersService(new DemoUsersRepository(db));
    expect(await service.seed(demoAccountSettings(validEnv))).toEqual({ created: 2, unchanged: 0 });
    expect(await service.seed(demoAccountSettings({ ...validEnv, SEED_ADMIN_PASSWORD: randomBytes(16).toString('hex') })))
      .toEqual({ created: 0, unchanged: 2 });
    expect(await db.query('SELECT role_name FROM roles ORDER BY role_name')).toEqual([
      { role_name: 'admin' }, { role_name: 'manager' },
    ]);
    const accounts = await users.find({ order: { username: 'ASC' }, relations: { role: true } });
    expect(accounts.map(({ username, passwordHash, role }) => [username, passwordHash, role.name])).toEqual([
      [validEnv.SEED_ADMIN_USERNAME, undefined, 'admin'],
      [validEnv.SEED_MANAGER_USERNAME, undefined, 'manager'],
    ]);
    const hashes = await users.createQueryBuilder('account').addSelect('account.passwordHash').orderBy('account.username').getMany();
    for (const [index, setting] of ['SEED_ADMIN_PASSWORD', 'SEED_MANAGER_PASSWORD'].entries()) {
      expect(hashes[index].passwordHash.startsWith('$argon2id$')).toBe(true);
      expect(await verify(hashes[index].passwordHash, validEnv[setting])).toBe(true);
    }
  } finally {
    await close();
  }
});
