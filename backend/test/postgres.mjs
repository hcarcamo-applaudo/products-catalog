import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { DataSource } from 'typeorm';
import { readDatabaseEnvironment } from '../dist/config/environment.config.js';
import { databaseOptions } from '../dist/database/database.config.js';

export async function createTestDatabase() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    throw new Error('Set TEST_DATABASE_URL to a local PostgreSQL database to run integration tests');
  }

  const schema = `test_${randomUUID().replaceAll('-', '')}`;
  const admin = new pg.Client({ connectionString: url });
  await admin.connect();
  try {
    await admin.query(`CREATE SCHEMA "${schema}"`);
  } finally {
    await admin.end();
  }

  const db = new DataSource({
    ...databaseOptions(readDatabaseEnvironment({ DATABASE_URL: url })),
    schema,
    extra: { options: `-c search_path=${schema}` },
  });

  async function close() {
    if (db.isInitialized) await db.destroy();
    const cleanup = new pg.Client({ connectionString: url });
    await cleanup.connect();
    try {
      await cleanup.query(`DROP SCHEMA "${schema}" CASCADE`);
    } finally {
      await cleanup.end();
    }
  }

  try {
    await db.initialize();
    await db.runMigrations();
    const connectionUrl = new URL(url);
    connectionUrl.searchParams.set('options', `-c search_path=${schema}`);
    return { db, close, connectionUrl: connectionUrl.href };
  } catch (error) {
    await close();
    throw error;
  }
}
