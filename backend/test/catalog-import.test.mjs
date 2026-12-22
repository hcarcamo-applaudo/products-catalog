import { readFile } from 'node:fs/promises';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { CatalogImportService } from '../dist/catalog/services/catalog-import.service.js';
import { parseCatalogCsv } from '../dist/catalog/utils/catalog-csv.js';
import { Product } from '../dist/catalog/entities/catalog.entities.js';
import { createTestDatabase } from './postgres.mjs';

let context;
let officialCsv;
beforeAll(async () => {
  context = await createTestDatabase();
  officialCsv = await readFile(new URL('../../data/productos.csv', import.meta.url));
});
afterAll(async () => { await context?.close(); });

test('reconciles the delivered CSV, previews without writes, and reapplies with stable IDs and evidence', async () => {
  const { db } = context;
  const products = db.getRepository(Product);
  const source = parseCatalogCsv(officialCsv);
  const service = new CatalogImportService(db);
  const expected = { read: 120, eligible: 107, exactDuplicates: 1, pending: 12, categories: 6, subcategories: 19 };

  expect(await service.run(source, false)).toMatchObject({ mode: 'preview', counts: { ...expected, added: 107 } });
  expect(await products.count()).toBe(0);
  expect(await db.query('SELECT sha256 FROM catalog_sources')).toEqual([]);
  expect(await service.run(source, true)).toMatchObject({ mode: 'applied', counts: { ...expected, added: 107 } });

  expect(await products.count()).toBe(107);
  const report = await db.query(`
    SELECT outcome, count(*)::int AS count FROM catalog_source_rows GROUP BY outcome ORDER BY outcome
  `);
  expect(report).toEqual([
    { outcome: 'duplicate', count: 1 }, { outcome: 'eligible', count: 107 }, { outcome: 'pending', count: 12 },
  ]);
  expect(await db.query("SELECT 1 FROM catalog_source_rows WHERE outcome = 'pending' AND cardinality(reasons) = 0")).toEqual([]);
  expect(await db.query('SELECT code FROM categories')).toHaveLength(6);
  expect(await db.query('SELECT code FROM sub_categories')).toHaveLength(19);
  const leading = await products.findOneByOrFail({ upcCode: source.products.find(({ upcCode }) => upcCode.startsWith('0')).upcCode });
  expect(leading.upcCode).toMatch(/^0[0-9]{11}$/);
  const sameSourceId = await db.query(`
    SELECT product_id FROM catalog_source_rows AS r JOIN products AS p USING (upc_code)
    WHERE r.outcome = 'eligible' AND r.source_id IN (
      SELECT source_id FROM catalog_source_rows WHERE outcome = 'eligible' GROUP BY source_id HAVING count(*) > 1
    )
  `);
  expect(new Set(sameSourceId.map(({ product_id }) => product_id)).size).toBe(2);

  const erased = source.products.find(({ upcCode }) => upcCode !== leading.upcCode);
  const outsider = '999999999999';
  await products.update({ id: leading.id }, { upcDescription: 'Edited locally', modifiedBy: 'admin' });
  await products.delete({ upcCode: erased.upcCode });
  await products.insert({
    upcCode: outsider, upcDescription: 'Added locally', addedBy: 'admin',
    categoryCode: leading.categoryCode, subCategoryCode: leading.subCategoryCode,
  });
  expect(await service.run(source, false)).toMatchObject({
    changes: { added: [erased.upcCode], updated: [leading.upcCode], removed: [{ upcCode: outsider, pendingRows: [] }] },
  });
  expect((await products.findOneByOrFail({ id: leading.id })).upcDescription).toBe('Edited locally');
  expect(await service.run(source, true)).toMatchObject({ counts: { added: 1, updated: 1, removed: 1 } });
  expect(await products.findOneByOrFail({ id: leading.id })).toMatchObject({
    upcDescription: leading.upcDescription, addedBy: leading.addedBy, modifiedBy: leading.modifiedBy,
    dateAdded: leading.dateAdded, updatedDate: leading.updatedDate,
  });
  expect(await products.existsBy({ upcCode: erased.upcCode })).toBe(true);
  expect(await products.existsBy({ upcCode: outsider })).toBe(false);
  expect(await service.run(source, true)).toMatchObject({ counts: { added: 0, updated: 0, removed: 0 } });
  expect(await db.query('SELECT row_number FROM catalog_source_rows')).toHaveLength(120);
});

const header = 'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy';
const date = '2026-01-15T14:30:00Z';
const csv = (...rows) => parseCatalogCsv(Buffer.from([header, ...rows].join('\n')));
const row = (upc, description, category = 'A') => `1,${description},${upc},${category},X,${date},${date},import,import`;

test('seeds only once, even with concurrent starts or after all products are deleted', async () => {
  const isolated = await createTestDatabase();
  try {
    const { db } = isolated;
    const service = new CatalogImportService(db);
    const original = csv(row('012345678901', 'Original'));
    const replacement = csv(row('012345678902', 'Replacement'));
    const results = await Promise.all([service.seed(original), service.seed(original)]);
    expect(results.map(({ mode }) => mode).sort()).toEqual(['applied', 'skipped']);
    expect(await db.query('SELECT upc_code FROM products')).toEqual([{ upc_code: '012345678901' }]);

    await db.query('DELETE FROM products');
    expect(await service.seed(replacement)).toEqual({ mode: 'skipped', reason: 'catalog_already_imported' });
    expect(await db.query('SELECT upc_code FROM products')).toEqual([]);
    expect(await db.query('SELECT sha256 FROM catalog_sources')).toEqual([{ sha256: original.sha256 }]);
  } finally {
    await isolated.close();
  }
});

test('explains conflicting removals and rolls back both data and evidence on a PostgreSQL failure', async () => {
  const isolated = await createTestDatabase();
  try {
    const db = isolated.db;
    const service = new CatalogImportService(db);
    const old = '012345678901';
    const next = '012345678902';
    const original = csv(row(old, 'Existing'));
    const replacement = csv(row(old, 'Conflict one'), row(old, 'Conflict two'), row(next, 'Replacement', 'B'));
    await service.run(original, true);
    expect(() => csv(row('123', 'Invalid'))).toThrow('no eligible products');

    await db.query('ALTER TABLE catalog_source_rows ADD CONSTRAINT test_reject_new_evidence CHECK (false) NOT VALID');
    await expect(service.run(replacement, true)).rejects.toMatchObject({ constraint: 'test_reject_new_evidence' });
    expect(await db.query('SELECT upc_code FROM products')).toEqual([{ upc_code: old }]);
    expect(await db.query('SELECT code FROM categories')).toEqual([{ code: 'A' }]);
    expect(await db.query('SELECT sha256 FROM catalog_sources')).toEqual([{ sha256: original.sha256 }]);

    await db.query('ALTER TABLE catalog_source_rows DROP CONSTRAINT test_reject_new_evidence');
    expect(await service.run(replacement, true)).toMatchObject({
      changes: { removed: [{ upcCode: old, pendingRows: [
        { rowNumber: 1, reasons: ['conflicting_upc'] }, { rowNumber: 2, reasons: ['conflicting_upc'] },
      ] }] },
    });
    expect(await db.query('SELECT upc_code FROM products')).toEqual([{ upc_code: next }]);
    expect(await db.query('SELECT code FROM categories ORDER BY code')).toEqual([{ code: 'A' }, { code: 'B' }]);
    expect(await db.query('SELECT row_number FROM catalog_source_rows')).toHaveLength(4);
  } finally {
    await isolated.close();
  }
});

test('recalculates under PostgreSQL lock after a concurrent product edit commits', async () => {
  const isolated = await createTestDatabase();
  const writer = isolated.db.createQueryRunner();
  let applying;
  try {
    const service = new CatalogImportService(isolated.db);
    const source = csv(row('012345678901', 'From CSV'));
    await service.run(source, true);
    await writer.startTransaction();
    await writer.query("UPDATE products SET upc_description = 'Edited locally'");
    applying = service.run(source, true);
    await vi.waitFor(async () => {
      expect(await isolated.db.query(`
        SELECT mode FROM pg_locks
        WHERE relation = to_regclass('products') AND mode = 'ShareRowExclusiveLock' AND NOT granted
      `)).toHaveLength(1);
    });
    await writer.commitTransaction();
    expect(await applying).toMatchObject({ counts: { updated: 1 } });
    expect(await isolated.db.query('SELECT upc_description FROM products')).toEqual([{ upc_description: 'From CSV' }]);
  } finally {
    if (writer.isTransactionActive) await writer.rollbackTransaction();
    await writer.release();
    await Promise.allSettled(applying ? [applying] : []);
    await isolated.close();
  }
});
