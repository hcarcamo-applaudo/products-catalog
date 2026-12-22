import { notFound } from 'next/navigation';
import { productRoute } from '../../../src/products/product-route';
import { ProductsScreen } from '../../../src/products/products-screen';

const notices = { created: 'Producto creado.', updated: 'Producto actualizado.', deleted: 'Producto eliminado.' };

export default async function Products({
  params, searchParams,
}: {
  params: Promise<{ parts?: string[] }>;
  searchParams: Promise<{ notice?: string | string[] }>;
}) {
  const route = productRoute((await params).parts);
  if (!route) notFound();
  if (route.kind !== 'list') return <ProductsScreen screen={route} />;

  const { notice } = await searchParams;
  return <ProductsScreen screen={{
    kind: 'list',
    notice: notice === 'created' || notice === 'updated' || notice === 'deleted' ? notices[notice] : '',
    showLastPage: notice === 'created',
  }} />;
}
