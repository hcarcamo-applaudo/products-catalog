import { In } from 'typeorm';
import type { DataSource } from 'typeorm';
import { Role, User } from '../entities/account.entities.js';

interface DemoAccount {
  role: string;
  username: string;
  passwordHash: string;
}

export class DemoUsersRepository {
  constructor(private readonly db: DataSource) {}

  seed(accounts: DemoAccount[]) {
    return this.db.transaction(async (manager) => {
      const roles = manager.getRepository(Role);
      const users = manager.getRepository(User);
      const names = accounts.map(({ role }) => role);
      await roles.createQueryBuilder().insert().values(names.map((name) => ({ name }))).orIgnore().execute();
      const ids = new Map((await roles.find({
        select: ['id', 'name'],
        where: { name: In(names) },
      })).map(({ id, name }) => [name, id]));

      const rows = accounts.map(({ role, username, passwordHash }) => {
        const roleId = ids.get(role);
        if (roleId === undefined) throw new Error('Demo role not found after provisioning');
        return { roleId, username, passwordHash };
      });
      const inserted = await users.createQueryBuilder().insert().values(rows)
        .orIgnore().returning(['username']).execute();
      const created = inserted.raw.length;
      return { created, unchanged: accounts.length - created };
    });
  }
}
