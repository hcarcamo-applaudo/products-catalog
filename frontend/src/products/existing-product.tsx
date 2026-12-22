import { useCatalogQuery } from '../catalog-client';
import type { LoadCatalog, Product } from '../catalog-client';
import { NotFoundMessage } from '../not-found-message';
import { CatalogErrorMessage } from './catalog-error-message';
import { ForbiddenResource } from './forbidden-resource';
import { ProductDetail } from './product-detail';
import { ProductForm } from './product-form';

export function ExistingProduct({ id, edit, load, admin, products }: {
  id: string; edit: boolean; load: LoadCatalog; admin: boolean; products: Product[];
}) {
  const { data, error, errorStatus, retry } = useCatalogQuery<Product>(load, `/products/${id}`);
  if (errorStatus === 404) return <NotFoundMessage message={error} />;
  if (errorStatus === 403) return <ForbiddenResource message={error} />;
  if (!data) return <>
    <h1>{edit ? 'Editar producto' : 'Detalle del producto'}</h1>
    {error ? <CatalogErrorMessage message={error} retry={retry} /> : <p role="status">Cargando producto…</p>}
  </>;
  return edit
    ? <ProductForm load={load} product={data} products={products} />
    : <ProductDetail product={data} load={load} admin={admin} />;
}
