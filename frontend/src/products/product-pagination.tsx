import type { FormEvent } from 'react';
import type { Table } from '@tanstack/react-table';
import type { Product } from '../catalog-client';
import ui from '../ui.module.css';
import styles from './products.module.css';

export function ProductPagination({ table }: { table: Table<Product> }) {
  const page = table.getState().pagination.pageIndex + 1;
  const pageCount = table.getPageCount();

  function goToPage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const target = Number(new FormData(form).get('page'));
    if (!Number.isInteger(target) || target < 1 || target > pageCount) return;
    table.setPageIndex(target - 1);
    form.reset();
  }

  return <nav className={styles.pagination} aria-label="Paginación del catálogo">
    <span>Página {page} de {pageCount} · Total: {table.getRowCount()}</span>
    <button className={`${ui.button} ${ui.secondary}`} disabled={!table.getCanPreviousPage()}
      onClick={() => table.previousPage()}>Anterior</button>
    <button className={`${ui.button} ${ui.secondary}`} disabled={!table.getCanNextPage()}
      onClick={() => table.nextPage()}>Siguiente</button>
    <form className={styles.pageJump} onSubmit={goToPage}>
      <label htmlFor="catalog-page">Ir a la página</label>
      <input className={ui.field} id="catalog-page" name="page" type="number" min={1} max={pageCount} required />
      <button className={ui.button}>Ir</button>
    </form>
  </nav>;
}
