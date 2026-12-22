import { afterAll, beforeAll, expect, test } from 'vitest';
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../dist/app.module.js';
import { Category, Product } from '../dist/catalog/entities/catalog.entities.js';
import { AppEnvironment } from '../dist/config/environment.config.js';
import { createTestDatabase } from './postgres.mjs';

let context;
beforeAll(async () => { context = await createTestDatabase(); });
afterAll(async () => { await context?.close(); });

test('configures and closes the Nest database with default listen settings', async () => {
  const priorUrl = process.env.DATABASE_URL;
  const priorSecret = process.env.JWT_SECRET;
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  process.env.JWT_SECRET = randomBytes(32).toString('base64');
  try {
    const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
    try {
      expect(app.get(DataSource).isInitialized).toBe(true);
      expect(app.get(AppEnvironment)).toMatchObject({ PORT: 3000, BIND_HOST: '127.0.0.1' });
    } finally {
      await app.close();
    }
  } finally {
    if (priorUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = priorUrl;
    if (priorSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = priorSecret;
  }
});

test('exits at startup with all invalid variable names and no configuration values', async () => {
  const rejectedValue = 'invalid-startup-value';
  const start = promisify(execFile)(process.execPath, [fileURLToPath(new URL('../dist/main.js', import.meta.url))], {
    env: { DATABASE_URL: rejectedValue, JWT_SECRET: rejectedValue, PORT: '0x1000', BIND_HOST: 'http://localhost:3000' },
    timeout: 4_000,
  });
  await expect(start).rejects.toMatchObject({
    code: 1,
    stderr: expect.stringContaining('Invalid environment variables: BIND_HOST, DATABASE_URL, JWT_SECRET, PORT'),
  });
  await expect(start).rejects.toMatchObject({ stderr: expect.not.stringContaining(rejectedValue) });
});

test('enforces UPC and composite classification while retaining evidence on deletion', async () => {
  const { db } = context;
  await db.query("INSERT INTO categories VALUES ('A'), ('B')");
  await db.query("INSERT INTO sub_categories VALUES ('A', 'X'), ('B', 'X')");
  const products = db.getRepository(Product);
  const record = { upcCode: '012345678901', upcDescription: 'Sample', categoryCode: 'A', subCategoryCode: 'X', addedBy: 'import' };
  await products.insert({ ...record });

  const categories = await db.getRepository(Category).find({ order: { code: 'ASC' }, relations: { subcategories: { products: true } } });
  expect(categories[0].subcategories[0].products[0]).toMatchObject({ upcCode: record.upcCode, id: expect.any(String) });
  expect(categories[1].subcategories[0].products).toEqual([]);
  const product = await products.findOneOrFail({ where: { upcCode: record.upcCode }, relations: { subcategory: { category: true } } });
  expect(product.subcategory.category.code).toBe('A');

  await expect(products.insert({ ...record })).rejects.toMatchObject({ code: '23505', constraint: 'uq_products_upc' });
  await expect(products.insert({ ...record, upcCode: '123' })).rejects.toMatchObject({ code: '23514' });
  await expect(products.insert({ ...record, upcCode: '012345678902\n' })).rejects.toMatchObject({ code: '23514' });
  await expect(products.insert({ ...record, upcCode: '012345678902', categoryCode: 'C' })).rejects.toMatchObject({ code: '23503' });
  await expect(products.insert({ ...record, upcCode: '012345678902', subCategoryCode: null })).rejects.toMatchObject({ code: '23502' });

  const source = 'a'.repeat(64);
  await db.query('INSERT INTO catalog_sources VALUES ($1)', [source]);
  await db.query("INSERT INTO catalog_source_rows (source_sha256, row_number, original_content, outcome, upc_code) VALUES ($1, 1, $2, 'eligible', $3)", [source, Buffer.from('source row'), record.upcCode]);
  await products.delete({ id: product.id });
  expect(await db.query('SELECT original_content FROM catalog_source_rows')).toEqual([{ original_content: Buffer.from('source row') }]);
});

test('reverts and reapplies the catalog migration', async () => {
  const isolated = await createTestDatabase();
  try {
    await isolated.db.undoLastMigration();
    expect(await isolated.db.query("SELECT to_regclass('auth_sessions') AS relation")).toEqual([{ relation: null }]);
    await isolated.db.undoLastMigration();
    expect(await isolated.db.query("SELECT to_regclass('users') AS relation")).toEqual([{ relation: null }]);
    await isolated.db.undoLastMigration();
    expect(await isolated.db.query("SELECT to_regclass('products') AS relation")).toEqual([{ relation: null }]);
    expect(await isolated.db.runMigrations()).toHaveLength(3);
  } finally {
    await isolated.close();
  }
});
