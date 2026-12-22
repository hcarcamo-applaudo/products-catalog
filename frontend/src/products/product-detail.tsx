import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { displayError } from '../catalog-client';
import type { LoadCatalog, Product } from '../catalog-client';
import ui from '../ui.module.css';
import { CatalogErrorMessage } from './catalog-error-message';
import { ProductAudit } from './product-audit';
import styles from './products.module.css';

export function ProductDetail({ product, load, admin }: { product: Product; load: LoadCatalog; admin: boolean }) {
  const router = useRouter();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    if (removing || !window.confirm(`¿Eliminar el producto con UPC ${product.upcCode}?`)) return;
    setError('');
    setRemoving(true);
    try {
      await load(`/products/${product.id}`, { method: 'DELETE' });
      router.push('/products?notice=deleted');
    } catch (error) {
      setError(displayError(error));
      setRemoving(false);
    }
  }

  return <>
    <h1>{product.upcDescription}</h1>
    <section className={styles.panel} aria-label="Datos del producto">
      <dl className={styles.values}>
        <div><dt>UPC</dt><dd>{product.upcCode}</dd></div>
        <div><dt>Categoría</dt><dd>{product.categoryCode}</dd></div>
        <div><dt>Subcategoría</dt><dd>{product.subCategoryCode}</dd></div>
      </dl>
      <ProductAudit product={product} />
    </section>
    {admin && <div className={styles.actions}>
      <Link className={`${ui.button} ${ui.secondary}`} href={`/products/${product.id}/edit`}>Editar producto</Link>
      <button className={`${ui.button} ${ui.danger}`} onClick={remove} disabled={removing}>{removing ? 'Eliminando…' : 'Eliminar producto'}</button>
    </div>}
    {error && <CatalogErrorMessage message={error} />}
  </>;
}
