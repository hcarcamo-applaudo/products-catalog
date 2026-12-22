import Link from 'next/link';
import { useEffect } from 'react';
import { useCatalogQuery } from '../catalog-client';
import type { LoadCatalog, Product } from '../catalog-client';
import ui from '../ui.module.css';
import { CatalogErrorMessage } from './catalog-error-message';
import { DateValue } from './date-value';
import { ForbiddenResource } from './forbidden-resource';
import styles from './products.module.css';

export function ProductList({ load, admin, notice, onLoaded }: {
  load: LoadCatalog; admin: boolean; notice: string; onLoaded: (products: Product[]) => void;
}) {
  const { data, error, errorStatus, retry } = useCatalogQuery<Product[]>(load, '/products');
  useEffect(() => { if (data) onLoaded(data); }, [data, onLoaded]);

  if (errorStatus === 403) return <ForbiddenResource message={error} />;

  return <>
    <div className={styles.heading}>
      <h1>Productos</h1>
      {admin && <Link href="/products/new" className={ui.button}>Nuevo producto</Link>}
    </div>
    {notice && data && <p className={styles.success} role="status">{notice}</p>}
    {error ? <CatalogErrorMessage message={error} retry={retry} />
      : !data ? <p role="status">Cargando productos…</p>
      : data.length === 0 ? <p>No hay productos en el catálogo.</p>
      : <div className={styles.tableScroll} role="region" aria-label="Listado de productos" tabIndex={0}>
        <table>
          <thead><tr>
            <th scope="col">Descripción</th><th scope="col">UPC</th>
            <th scope="col">Categoría</th><th scope="col">Subcategoría</th>
            <th scope="col">Fecha de alta (UTC)</th><th scope="col">Fecha de modificación (UTC)</th>
          </tr></thead>
          <tbody>{data.map((product) => <tr key={product.id}>
            <td><Link className={styles.textLink} href={`/products/${product.id}`}>{product.upcDescription}</Link></td>
            <td>{product.upcCode}</td><td>{product.categoryCode}</td><td>{product.subCategoryCode}</td>
            <td><DateValue value={product.dateAdded} /></td>
            <td><DateValue value={product.updatedDate} /></td>
          </tr>)}</tbody>
        </table>
      </div>}
  </>;
}
