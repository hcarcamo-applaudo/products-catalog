import { In } from 'typeorm';
import type { EntityManager } from 'typeorm';
import { Category, Product, SubCategory } from '../entities/catalog.entities.js';
import type { CatalogProduct, CatalogSource } from '../utils/catalog-csv.js';

export class CatalogImportRepository {
  constructor(private readonly manager: EntityManager) {}

  async lockProductWrites(): Promise<void> {
    // Serialize loads with INSERT, UPDATE, and DELETE while still allowing readers.
    await this.manager.query('LOCK TABLE products IN SHARE ROW EXCLUSIVE MODE');
  }

  async hasImportedSources(): Promise<boolean> {
    const [result] = await this.manager.query<{ imported: boolean }[]>(
      'SELECT EXISTS (SELECT 1 FROM catalog_sources) AS imported',
    );
    return result.imported;
  }

  readProducts(): Promise<CatalogProduct[]> {
    return this.manager.getRepository(Product).find({
      select: ['upcCode', 'upcDescription', 'categoryCode', 'subCategoryCode', 'dateAdded', 'updatedDate', 'addedBy', 'modifiedBy'],
      order: { upcCode: 'ASC' },
    });
  }

  async writeProducts(
    categories: Category['code'][],
    subcategories: Pick<SubCategory, 'categoryCode' | 'code'>[],
    changes: CatalogProduct[],
    removals: string[],
  ): Promise<void> {
    await this.manager.createQueryBuilder().insert().into(Category)
      .values(categories.map((code) => ({ code }))).orIgnore().execute();
    await this.manager.createQueryBuilder().insert().into(SubCategory)
      .values(subcategories).orIgnore().execute();

    const products = this.manager.getRepository(Product);
    if (changes.length > 0) await products.upsert(changes, ['upcCode']);
    if (removals.length > 0) await products.delete({ upcCode: In(removals) });
  }

  async recordSource({ sha256, rows }: CatalogSource): Promise<void> {
    const inserted: { sha256: string }[] = await this.manager.query(
      'INSERT INTO catalog_sources (sha256) VALUES ($1) ON CONFLICT DO NOTHING RETURNING sha256',
      [sha256],
    );
    if (inserted.length === 0) return;

    await this.manager.query(`
      INSERT INTO catalog_source_rows (source_sha256, row_number, original_content, outcome, reasons, source_id, upc_code)
      SELECT $1, row_number, decode(original_hex, 'hex'), outcome, reasons, source_id, upc_code
      FROM jsonb_to_recordset($2::jsonb) AS row(
        row_number integer, original_hex text, outcome text, reasons text[], source_id text, upc_code text
      )
    `, [
      sha256,
      JSON.stringify(rows.map(({ rowNumber, originalContent, outcome, reasons, sourceId, upcCode }) => ({
        row_number: rowNumber,
        original_hex: Buffer.from(originalContent, 'utf8').toString('hex'),
        outcome,
        reasons,
        source_id: sourceId,
        upc_code: upcCode,
      }))),
    ]);
  }
}
