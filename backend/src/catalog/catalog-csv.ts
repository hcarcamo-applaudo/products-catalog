import { createHash } from 'node:crypto';
import { CsvError, parse } from 'csv-parse/sync';
import type { Product } from './catalog.entities.js';

const header = [
  'Id', 'UpcDescription', 'UpcCode', 'CategoryCode', 'SubCategoryCode',
  'DateAdded', 'UpdatedDate', 'AddedBy', 'ModifiedBy',
];

function isUpc(value: string): boolean {
  return value.length === 12 && /^[0-9]{12}$/.test(value);
}

export class CatalogInputError extends Error {}

export type CatalogProduct = Omit<Product, 'id' | 'subcategory'>;

export interface SourceRow {
  rowNumber: number;
  originalContent: string;
  sourceId: string | null;
  upcCode: string | null;
  outcome: 'eligible' | 'duplicate' | 'pending';
  reasons: string[];
}

export interface CatalogSource {
  sha256: string;
  rows: SourceRow[];
  products: CatalogProduct[];
}

interface CsvRecord {
  record: string[];
  raw: string;
}

function readRecords(bytes: Buffer): CsvRecord[] {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (error) {
    if (error instanceof TypeError) throw new CatalogInputError('The CSV is not valid UTF-8');
    throw error;
  }
  try {
    // The parser wraps array records with raw metadata, but its overload doesn't model `raw`.
    const records: unknown = parse(text, { raw: true, relax_column_count: true });
    return records as CsvRecord[];
  } catch (error) {
    if (error instanceof CsvError) {
      throw new CatalogInputError(`Cannot parse the CSV (${error.code})`);
    }
    throw error;
  }
}

function utcDate(value: string): Date | null {
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}Z$/.test(value)) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.valueOf()) || date.toISOString() !== value.replace(/Z$/, '.000Z')) return null;
  return date;
}

export function parseCatalogCsv(bytes: Buffer): CatalogSource {
  const [first, ...records] = readRecords(bytes);
  if (!first || first.record.length !== header.length || !header.every((field, i) => first.record[i] === field)) {
    throw new CatalogInputError(`Expected CSV header: ${header.join(',')}`);
  }

  const originals = new Set<string>();
  const upcCounts = new Map<string, number>();
  const sourceRows = records.map(({ record, raw }, i) => {
    const originalContent = raw.replace(/(?:\r\n|\n|\r)$/, '');
    const exactDuplicate = originals.has(originalContent);
    originals.add(originalContent);
    return { record, originalContent, exactDuplicate, rowNumber: i + 1 };
  });
  for (const { record: [, , upc], exactDuplicate } of sourceRows) {
    if (!exactDuplicate && upc !== undefined && isUpc(upc)) upcCounts.set(upc, (upcCounts.get(upc) ?? 0) + 1);
  }

  const products: CatalogProduct[] = [];
  const rows = sourceRows.map(({ record, originalContent, exactDuplicate, rowNumber }): SourceRow => {
    const [id = '', upcDescription = '', upcCode = '', categoryCode = '', subCategoryCode = '',
      added = '', updated = '', addedBy = '', modifiedBy = ''] = record;
    const validId = id === id.trim() && /^-?[0-9]+$/.test(id);
    const validUpc = isUpc(upcCode);
    const row = { rowNumber, originalContent, sourceId: validId ? id : null, upcCode: validUpc ? upcCode : null };
    if (exactDuplicate) return { ...row, outcome: 'duplicate', reasons: [] };

    const reasons: string[] = [];
    if (record.length !== header.length) reasons.push('invalid_column_count');
    if (record.some((value) => value.includes('\0'))) reasons.push('unsupported_null_byte');
    if (!validId) reasons.push('invalid_source_id');
    if (!upcDescription.trim()) reasons.push('missing_description');
    if (!categoryCode.trim()) reasons.push('missing_category');
    if (!subCategoryCode.trim()) reasons.push('missing_subcategory');
    if (!validUpc) reasons.push('invalid_upc');
    if ((upcCounts.get(upcCode) ?? 0) > 1) reasons.push('conflicting_upc');

    const dateAdded = utcDate(added);
    const updatedDate = utcDate(updated);
    if (!dateAdded) reasons.push('invalid_date_added');
    if (!updatedDate) reasons.push('invalid_updated_date');

    if (reasons.length > 0 || !dateAdded || !updatedDate) return { ...row, outcome: 'pending', reasons };
    products.push({ upcCode, upcDescription, categoryCode, subCategoryCode, dateAdded, updatedDate, addedBy, modifiedBy });
    return { ...row, outcome: 'eligible', reasons };
  });

  if (products.length === 0) {
    throw new CatalogInputError(`The CSV has no eligible products (${rows.length} rows); the catalog was not replaced`);
  }
  return { sha256: createHash('sha256').update(bytes).digest('hex'), rows, products };
}
