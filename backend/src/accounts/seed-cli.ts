import 'reflect-metadata';
import { DataSource, QueryFailedError } from 'typeorm';
import { InvalidEnvironmentError, readDatabaseEnvironment } from '../config/environment.config.js';
import { databaseOptions } from '../database/database.config.js';
import { DemoUsersRepository } from './repositories/demo-users.repository.js';
import { DemoUsersService, demoAccountSettings } from './services/demo-users.service.js';

try {
  const settings = demoAccountSettings(process.env);
  const db = new DataSource(databaseOptions(readDatabaseEnvironment(process.env)));
  await db.initialize();
  try {
    const result = await new DemoUsersService(new DemoUsersRepository(db)).seed(settings);
    console.log(JSON.stringify(result));
  } finally {
    await db.destroy();
  }
} catch (error) {
  if (error instanceof InvalidEnvironmentError) {
    console.error(error.message);
  } else if (error instanceof QueryFailedError) {
    console.error(`Could not seed demo accounts in PostgreSQL (${error.driverError.code ?? 'unknown SQLSTATE'})`);
  } else if (error instanceof Error && 'code' in error) {
    console.error(`Demo account provisioning failed (${error.code}); check the database connection`);
  } else {
    console.error('Demo account provisioning failed unexpectedly');
  }
  process.exitCode = 1;
}
