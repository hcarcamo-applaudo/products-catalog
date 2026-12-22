import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useCatalogQuery } from '../catalog-client';
import type { Product, ProductPage } from '../catalog-client';
import ui from '../ui.module.css';
import { CatalogErrorMessage } from './catalog-error-message';
import { useProductCatalog } from './catalog-provider';
import { DateValue } from './date-value';
import { ForbiddenResource } from './forbidden-resource';
import { ProductPagination } from './product-pagination';
import styles from './products.module.css';

const column = createColumnHelper<Product>();
const columns = [
  column.accessor('upcDescription', {
    header: 'Descripción',
    cell: ({ row, getValue }) => <Link className={styles.textLink} href={`/products/${row.original.id}`}>{getValue()}</Link>,
  }),
  column.accessor('upcCode', { header: 'UPC' }),
  column.accessor('categoryCode', { header: 'Categoría' }),
  column.accessor('subCategoryCode', { header: 'Subcategoría' }),
  column.accessor('dateAdded', { header: 'Fecha de alta (UTC)', cell: ({ getValue }) => <DateValue value={getValue()} /> }),
  column.accessor('updatedDate', { header: 'Fecha de modificación (UTC)', cell: ({ getValue }) => <DateValue value={getValue()} /> }),
];
const emptyProducts: Product[] = [];

export function ProductList({ notice, showLastPage }: { notice: string; showLastPage: boolean }) {
  const { admin, load, pagination, setPagination } = useProductCatalog();
  const [jumpToLast, setJumpToLast] = useState(showLastPage);
  const { pageIndex, pageSize } = pagination;
  const { data, error, errorStatus, retry } = useCatalogQuery<ProductPage>(
    load, `/products?page=${pageIndex + 1}&pageSize=${pageSize}`,
  );
  const table = useReactTable({
    data: data?.items ?? emptyProducts,
    columns,
    getRowId: (product) => product.id,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    rowCount: data?.total ?? 0,
    state: { pagination },
    onPaginationChange: setPagination,
  });
  const lastPageIndex = Math.max(0, table.getPageCount() - 1);
  const targetPage = jumpToLast ? lastPageIndex : Math.min(pageIndex, lastPageIndex);
  const pageReady = data && pageIndex === targetPage;

  useEffect(() => {
    if (!data) return;
    if (jumpToLast) setJumpToLast(false);
    if (pageIndex !== targetPage) setPagination({ pageIndex: targetPage, pageSize });
  }, [data, jumpToLast, pageIndex, pageSize, setPagination, targetPage]);

  if (errorStatus === 403) return <ForbiddenResource message={error} />;

  return <>
    <div className={styles.heading}>
      <h1>Productos</h1>
      {admin && <Link href="/products/new" className={ui.button}>Nuevo producto</Link>}
    </div>
    {notice && pageReady && <p className={styles.success} role="status">{notice}</p>}
    {error ? <CatalogErrorMessage message={error} retry={retry} />
      : !pageReady ? <p role="status">Cargando productos…</p>
      : data.total === 0 ? <p>No hay productos en el catálogo.</p>
      : <>
        <div className={styles.tableScroll} role="region" aria-label="Listado de productos" tabIndex={0}>
          <table>
            <thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>
              {group.headers.map((header) => <th key={header.id} scope="col">
                {flexRender(header.column.columnDef.header, header.getContext())}
              </th>)}
            </tr>)}</thead>
            <tbody>{table.getRowModel().rows.map((row) => <tr key={row.id}>
              {row.getVisibleCells().map((cell) => <td key={cell.id}>
                {flexRender(cell.column.columnDef.cell, cell.getContext())}
              </td>)}
            </tr>)}</tbody>
          </table>
        </div>
        <ProductPagination table={table} />
      </>}
  </>;
}
