import 'reflect-metadata';
import { readFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { DataSource, QueryFailedError } from 'typeorm';
import { InvalidEnvironmentError, readDatabaseEnvironment } from '../../config/environment.config.js';
import { databaseOptions } from '../../database/database.config.js';
import { CatalogImportService } from '../services/catalog-import.service.js';
import { CatalogInputError, parseCatalogCsv } from './catalog-csv.js';

try {
  const { values } = parseArgs({
    options: { file: { type: 'string' }, apply: { type: 'boolean' }, seed: { type: 'boolean' } },
  });
  if (values.apply && values.seed) throw new CatalogInputError('Use either --apply or --seed, not both');
  const path = values.file ?? new URL('../../../../data/productos-corregido.csv', import.meta.url);
  const source = parseCatalogCsv(await readFile(path));
  const db = new DataSource(databaseOptions(readDatabaseEnvironment(process.env)));
  await db.initialize();
  try {
    const service = new CatalogImportService(db);
    const report = values.seed ? await service.seed(source) : await service.run(source, values.apply === true);
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await db.destroy();
  }
} catch (error) {
  if (error instanceof CatalogInputError || error instanceof InvalidEnvironmentError) {
    console.error(error.message);
  } else if (error instanceof QueryFailedError) {
    console.error(`Catalog import failed in PostgreSQL (${error.driverError.code ?? 'unknown SQLSTATE'})`);
  } else if (error instanceof Error && 'code' in error) {
    console.error(`Catalog import failed (${error.code}); check the CLI arguments, file and database connection`);
  } else {
    console.error('Catalog import failed unexpectedly');
  }
  process.exitCode = 1;
}
