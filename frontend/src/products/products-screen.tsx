'use client';

import Link from 'next/link';
import type { ProductScreen } from '../catalog-client';
import ui from '../ui.module.css';
import { useProductCatalog } from './catalog-provider';
import { ExistingProduct } from './existing-product';
import { ForbiddenResource } from './forbidden-resource';
import { ProductForm } from './product-form';
import { ProductList } from './product-list';
import styles from './products.module.css';

export function ProductsScreen({ screen }: { screen: ProductScreen }) {
  const { admin, load } = useProductCatalog();
  const editing = screen.kind === 'create' || screen.kind === 'edit';

  return <main className={ui.shell}>
    {screen.kind !== 'list' && <Link className={styles.textLink} href="/products">Volver al catálogo</Link>}
    {editing && !admin
      ? <ForbiddenResource />
      : screen.kind === 'list'
        ? <ProductList notice={screen.notice} showLastPage={screen.showLastPage} />
        : screen.kind === 'create'
          ? <ProductForm load={load} />
          : <ExistingProduct key={`${screen.kind}-${screen.id}`} id={screen.id} edit={editing}
              load={load} admin={admin} />}
  </main>;
}
