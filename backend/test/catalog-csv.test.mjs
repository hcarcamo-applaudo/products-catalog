import { expect, test } from 'vitest';
import { parseCatalogCsv } from '../dist/catalog/utils/catalog-csv.js';

const header = 'Id,UpcDescription,UpcCode,CategoryCode,SubCategoryCode,DateAdded,UpdatedDate,AddedBy,ModifiedBy';
const date = '2026-01-15T14:30:00Z';

test('preserves quoted fields and source content across line breaks and detects an exact duplicate', () => {
  const raw = `1,"Beans, dry\r\nLarge",012345678901,A,X,${date},${date},import,import`;
  const source = parseCatalogCsv(Buffer.from(`\uFEFF${header}\r\n${raw}\r\n${raw}`));
  expect(source.rows.map(({ rowNumber, outcome, originalContent }) => ({ rowNumber, outcome, originalContent }))).toEqual([
    { rowNumber: 1, outcome: 'eligible', originalContent: raw },
    { rowNumber: 2, outcome: 'duplicate', originalContent: raw },
  ]);
  expect(source.products).toEqual([expect.objectContaining({
    upcCode: '012345678901',
    upcDescription: 'Beans, dry\r\nLarge',
    dateAdded: new Date(date),
  })]);
});

test('rejects malformed input before it can replace the catalog', () => {
  expect(() => parseCatalogCsv(Buffer.from([0xff]))).toThrow('not valid UTF-8');
  expect(() => parseCatalogCsv(Buffer.from(''))).toThrow('Expected CSV header');
  expect(() => parseCatalogCsv(Buffer.from(`${header}\n1,"unclosed`))).toThrow('Cannot parse the CSV');
  expect(() => parseCatalogCsv(Buffer.from(`${header}\n1,Product,012345678901,A,X,2026-02-30T00:00:00Z,${date},import,import`)))
    .toThrow('no eligible products (1 rows)');
});

test('records reasons by row without allowing a malformed conflict to pick a winner', () => {
  const source = parseCatalogCsv(Buffer.from([
    header,
    `1,Good,012345678901,A,X,${date},${date},import,import`,
    `not-an-id,\0,012345678902,,X,${date},not-a-date,import,import`,
    `3,Other,012345678902,A,X,${date},${date},import,import`,
    `"4\n",Other,"012345678903\n",A,X,${date},${date},import,import`,
  ].join('\n')));
  expect(source.rows[1].reasons).toEqual([
    'unsupported_null_byte', 'invalid_source_id', 'missing_category', 'conflicting_upc', 'invalid_updated_date',
  ]);
  expect(source.rows[2]).toMatchObject({ outcome: 'pending', reasons: ['conflicting_upc'] });
  expect(source.rows[3]).toMatchObject({ outcome: 'pending', reasons: ['invalid_source_id', 'invalid_upc'] });
});
