import type { DataSource } from 'typeorm';
import { CatalogImportRepository } from '../repositories/catalog-import.repository.js';
import type { CatalogProduct, CatalogSource } from '../utils/catalog-csv.js';

function sameProduct(current: CatalogProduct, incoming: CatalogProduct): boolean {
  return current.upcDescription === incoming.upcDescription
    && current.categoryCode === incoming.categoryCode
    && current.subCategoryCode === incoming.subCategoryCode
    && current.dateAdded.valueOf() === incoming.dateAdded.valueOf()
    && current.updatedDate?.valueOf() === incoming.updatedDate?.valueOf()
    && current.addedBy === incoming.addedBy
    && current.modifiedBy === incoming.modifiedBy;
}

export class CatalogImportService {
  constructor(private readonly db: DataSource) {}

  run(source: CatalogSource, apply: boolean) {
    if (!apply) return this.reconcile(new CatalogImportRepository(this.db.manager), source, false);

    return this.withProductWriteLock((repository) => this.reconcile(repository, source, true));
  }

  seed(source: CatalogSource) {
    return this.withProductWriteLock(async (repository) => {
      if (await repository.hasImportedSources()) {
        return { mode: 'skipped', reason: 'catalog_already_imported' };
      }
      return this.reconcile(repository, source, true);
    });
  }

  private withProductWriteLock<T>(action: (repository: CatalogImportRepository) => Promise<T>): Promise<T> {
    return this.db.transaction('READ COMMITTED', async (manager) => {
      const repository = new CatalogImportRepository(manager);
      await repository.lockProductWrites();
      return action(repository);
    });
  }

  private async reconcile(repository: CatalogImportRepository, source: CatalogSource, apply: boolean) {
    const categories = [...new Set(source.products.map(({ categoryCode }) => categoryCode))];
    const subcategories = [...new Map(source.products.map(({ categoryCode, subCategoryCode }) => [
      JSON.stringify([categoryCode, subCategoryCode]), { categoryCode, code: subCategoryCode },
    ])).values()];
    const incoming = new Set(source.products.map(({ upcCode }) => upcCode));
    const current = new Map((await repository.readProducts()).map((product) => [product.upcCode, product]));
    const pendingRows = source.rows.filter(({ outcome }) => outcome === 'pending');
    const pendingByUpc = new Map<string, typeof pendingRows>();
    for (const row of pendingRows) {
      if (row.upcCode !== null) {
        const sameUpc = pendingByUpc.get(row.upcCode) ?? [];
        sameUpc.push(row);
        pendingByUpc.set(row.upcCode, sameUpc);
      }
    }

    const added: CatalogProduct[] = [];
    const updated: CatalogProduct[] = [];
    for (const product of source.products) {
      const prev = current.get(product.upcCode);
      if (!prev) added.push(product);
      else if (!sameProduct(prev, product)) updated.push(product);
    }
    const removed = [...current.keys()].filter((upc) => !incoming.has(upc));

    if (apply) {
      await repository.writeProducts(categories, subcategories, [...added, ...updated], removed);
      await repository.recordSource(source);
    }

    const reportRow = ({ rowNumber, upcCode, reasons }: typeof pendingRows[number]) => ({ rowNumber, upcCode, reasons });
    return {
      mode: apply ? 'applied' : 'preview',
      sha256: source.sha256,
      counts: {
        read: source.rows.length,
        eligible: source.products.length,
        exactDuplicates: source.rows.filter(({ outcome }) => outcome === 'duplicate').length,
        pending: pendingRows.length,
        categories: categories.length,
        subcategories: subcategories.length,
        added: added.length,
        updated: updated.length,
        removed: removed.length,
      },
      changes: {
        added: added.map(({ upcCode }) => upcCode),
        updated: updated.map(({ upcCode }) => upcCode),
        removed: removed.map((upcCode) => ({ upcCode, pendingRows: (pendingByUpc.get(upcCode) ?? []).map(reportRow) })),
      },
      pendingRows: pendingRows.map(reportRow),
    };
  }
}
