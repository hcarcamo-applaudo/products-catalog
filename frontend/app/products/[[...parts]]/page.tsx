import { notFound } from 'next/navigation';
import type { ProductScreen } from '../../../src/catalog-client';
import { ProductsScreen } from '../../../src/products/products-screen';

const notices = { created: 'Producto creado.', updated: 'Producto actualizado.', deleted: 'Producto eliminado.' };

export default async function Products({
  params, searchParams,
}: {
  params: Promise<{ parts?: string[] }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const { parts = [] } = await params;
  let screen: ProductScreen;
  if (parts.length === 0) {
    const { notice } = await searchParams;
    screen = {
      kind: 'list',
      notice: notice === 'created' || notice === 'updated' || notice === 'deleted' ? notices[notice] : '',
    };
  } else if (parts.length === 1 && parts[0] === 'new') {
    screen = { kind: 'create' };
  } else if (/^[1-9][0-9]{0,18}$/.test(parts[0]) && parts.length === 1) {
    screen = { kind: 'detail', id: parts[0] };
  } else if (/^[1-9][0-9]{0,18}$/.test(parts[0]) && parts.length === 2 && parts[1] === 'edit') {
    screen = { kind: 'edit', id: parts[0] };
  } else {
    notFound();
  }
  return <ProductsScreen screen={screen} />;
}
