import { randomBytes } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { AppModule } from '../dist/app.module.js';
import { DemoUsersRepository } from '../dist/accounts/repositories/demo-users.repository.js';
import { DemoUsersService, demoAccountSettings } from '../dist/accounts/services/demo-users.service.js';
import { configureHttp } from '../dist/config/http/http.config.js';
import { createTestDatabase } from './postgres.mjs';

export async function createHttpApp() {
  const database = await createTestDatabase();
  const admin = { username: 'admin@example.test', password: randomBytes(16).toString('hex') };
  const manager = { username: 'manager@example.test', password: randomBytes(16).toString('hex') };
  let app;
  try {
    const seed = new DemoUsersService(new DemoUsersRepository(database.db));
    await seed.seed(demoAccountSettings({
      SEED_ADMIN_USERNAME: admin.username, SEED_ADMIN_PASSWORD: admin.password,
      SEED_MANAGER_USERNAME: manager.username, SEED_MANAGER_PASSWORD: manager.password,
    }));
    process.env.DATABASE_URL = database.connectionUrl;
    process.env.JWT_SECRET = randomBytes(32).toString('base64');
    app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
    configureHttp(app);
    await app.init();
    return {
      ...database, app, admin, manager, http: request(app.getHttpServer()),
      async close() {
        await app.close();
        await database.close();
      },
    };
  } catch (error) {
    await app?.close();
    await database.close();
    throw error;
  }
}
