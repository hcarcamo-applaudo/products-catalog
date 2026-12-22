import type { Product } from '../catalog-client';
import { DateValue } from './date-value';
import styles from './products.module.css';

export function ProductAudit({ product }: { product: Product }) {
  return <section aria-label="Auditoría">
    <h2>Auditoría</h2>
    <dl className={styles.values}>
      <div><dt>Fecha de alta (UTC)</dt><dd><DateValue value={product.dateAdded} /></dd></div>
      <div><dt>Creado por</dt><dd>{product.addedBy}</dd></div>
      <div><dt>Fecha de modificación (UTC)</dt><dd><DateValue value={product.updatedDate} /></dd></div>
      <div><dt>Modificado por</dt><dd>{product.modifiedBy ?? <span aria-label="Sin valor">—</span>}</dd></div>
    </dl>
  </section>;
}
