'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { displayError, useCatalog, useCatalogQuery } from './catalog-client';
import type { CatalogCode, LoadCatalog, Product, ProductFields, ProductScreen } from './catalog-client';
import { SessionGate } from './session-gate';
import type { SessionUser } from './session-server';

const CatalogContext = createContext<{
  admin: boolean;
  load: LoadCatalog;
  products: Product[];
  setProducts: (products: Product[]) => void;
} | null>(null);

function CatalogProvider({ user, endSession, children }: {
  user: SessionUser; endSession: () => void; children: ReactNode;
}) {
  const load = useCatalog(endSession);
  const [products, setProducts] = useState<Product[]>([]);
  const admin = user.role === 'admin';
  const value = useMemo(() => ({ admin, load, products, setProducts }), [admin, load, products]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function ProductsSession({ children }: { children: ReactNode }) {
  return <SessionGate>{(user, endSession) =>
    <CatalogProvider key={user.username} user={user} endSession={endSession}>{children}</CatalogProvider>
  }</SessionGate>;
}

export function ProductsScreen({ screen }: { screen: ProductScreen }) {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error('Falta el contexto del catálogo');
  const { admin, load, products, setProducts } = catalog;
  const editing = screen.kind === 'create' || screen.kind === 'edit';

  return <main className="shell catalog">
    {screen.kind !== 'list' && <Link href="/products">Volver al catálogo</Link>}
    {editing && !admin
      ? <><h1>Acceso restringido</h1><p role="alert">Tu cuenta solo puede consultar productos.</p></>
      : screen.kind === 'list'
        ? <ProductList load={load} admin={admin} notice={screen.notice} onLoaded={setProducts} />
        : screen.kind === 'create'
          ? <ProductForm load={load} products={products} />
          : <ExistingProduct key={`${screen.kind}-${screen.id}`} id={screen.id} edit={editing}
              load={load} admin={admin} products={products} />}
  </main>;
}

function CatalogErrorMessage({ message, retry }: { message: string; retry?: () => void }) {
  return <div><p role="alert">{message}</p>{retry && <button type="button" className="secondary" onClick={retry}>Reintentar</button>}</div>;
}

function ProductList({ load, admin, notice, onLoaded }: {
  load: LoadCatalog; admin: boolean; notice: string; onLoaded: (products: Product[]) => void;
}) {
  const { data, error, retry } = useCatalogQuery<Product[]>(load, '/products');
  useEffect(() => { if (data) onLoaded(data); }, [data, onLoaded]);

  return <>
    <div className="catalog-heading">
      <h1>Productos</h1>
      {admin && <Link href="/products/new" className="button">Nuevo producto</Link>}
    </div>
    {notice && data && <p className="success" role="status">{notice}</p>}
    {error ? <CatalogErrorMessage message={error} retry={retry} />
      : !data ? <p role="status">Cargando productos…</p>
      : data.length === 0 ? <p>No hay productos en el catálogo.</p>
      : <div className="table-scroll" role="region" aria-label="Listado de productos" tabIndex={0}>
        <table>
          <thead><tr>
            <th scope="col">Descripción</th><th scope="col">UPC</th>
            <th scope="col">Categoría</th><th scope="col">Subcategoría</th>
            <th scope="col">Fecha de alta (UTC)</th><th scope="col">Fecha de modificación (UTC)</th>
          </tr></thead>
          <tbody>{data.map((product) => <tr key={product.id}>
            <td><Link href={`/products/${product.id}`}>{product.upcDescription}</Link></td>
            <td>{product.upcCode}</td><td>{product.categoryCode}</td><td>{product.subCategoryCode}</td>
            <td><DateValue value={product.dateAdded} /></td>
            <td><DateValue value={product.updatedDate} /></td>
          </tr>)}</tbody>
        </table>
      </div>}
  </>;
}

function ExistingProduct({ id, edit, load, admin, products }: {
  id: string; edit: boolean; load: LoadCatalog; admin: boolean; products: Product[];
}) {
  const { data, error, retry } = useCatalogQuery<Product>(load, `/products/${id}`);
  if (!data) return <>
    <h1>{edit ? 'Editar producto' : 'Detalle del producto'}</h1>
    {error ? <CatalogErrorMessage message={error} retry={retry} /> : <p role="status">Cargando producto…</p>}
  </>;
  return edit
    ? <ProductForm load={load} product={data} products={products} />
    : <ProductDetail product={data} load={load} admin={admin} />;
}

function ProductDetail({ product, load, admin }: { product: Product; load: LoadCatalog; admin: boolean }) {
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
    <section className="catalog-panel" aria-label="Datos del producto">
      <dl className="product-values">
        <div><dt>UPC</dt><dd>{product.upcCode}</dd></div>
        <div><dt>Categoría</dt><dd>{product.categoryCode}</dd></div>
        <div><dt>Subcategoría</dt><dd>{product.subCategoryCode}</dd></div>
      </dl>
      <ProductAudit product={product} />
    </section>
    {admin && <div className="catalog-actions">
      <Link className="button secondary" href={`/products/${product.id}/edit`}>Editar producto</Link>
      <button className="danger" onClick={remove} disabled={removing}>{removing ? 'Eliminando…' : 'Eliminar producto'}</button>
    </div>}
    {error && <CatalogErrorMessage message={error} />}
  </>;
}

function DateValue({ value }: { value: string | null }) {
  return value ? <time dateTime={value}>{value}</time> : <span aria-label="Sin valor">—</span>;
}

function ProductAudit({ product }: { product: Product }) {
  return <section aria-label="Auditoría">
    <h2>Auditoría</h2>
    <dl className="product-values">
      <div><dt>Fecha de alta (UTC)</dt><dd><DateValue value={product.dateAdded} /></dd></div>
      <div><dt>Creado por</dt><dd>{product.addedBy}</dd></div>
      <div><dt>Fecha de modificación (UTC)</dt><dd><DateValue value={product.updatedDate} /></dd></div>
      <div><dt>Modificado por</dt><dd>{product.modifiedBy ?? <span aria-label="Sin valor">—</span>}</dd></div>
    </dl>
  </section>;
}

function validateFields(fields: ProductFields, products: Product[], id?: string) {
  const errors: Partial<Record<keyof ProductFields, string>> = {};
  if (!fields.upcDescription.trim()) errors.upcDescription = 'Escribe una descripción.';
  if (!/^[0-9]{12}$/.test(fields.upcCode)) errors.upcCode = 'El UPC debe tener doce dígitos.';
  else if (products.some((item) => item.upcCode === fields.upcCode && item.id !== id)) {
    errors.upcCode = 'Ya existe un producto con este UPC.';
  }
  if (!fields.categoryCode) errors.categoryCode = 'Selecciona una categoría.';
  if (!fields.subCategoryCode) errors.subCategoryCode = 'Selecciona una subcategoría.';
  return errors;
}

function ProductForm({ load, product, products }: { load: LoadCatalog; product?: Product; products: Product[] }) {
  const router = useRouter();
  const [fields, setFields] = useState<ProductFields>(() => ({
    upcDescription: product?.upcDescription ?? '',
    upcCode: product?.upcCode ?? '',
    categoryCode: product?.categoryCode ?? '',
    subCategoryCode: product?.subCategoryCode ?? '',
  }));
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const categories = useCatalogQuery<CatalogCode[]>(load, '/categories');
  const subcategories = useCatalogQuery<CatalogCode[]>(load, fields.categoryCode
    ? `/categories/${encodeURIComponent(fields.categoryCode)}/subcategories` : null);
  const errors = submitted ? validateFields(fields, products, product?.id) : {};

  function change(field: keyof ProductFields, value: string) {
    setMessage('');
    setFields((previous) => ({
      ...previous, [field]: value,
      ...(field === 'categoryCode' ? { subCategoryCode: '' } : {}),
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !categories.data || (fields.categoryCode && !subcategories.data)) return;
    setSubmitted(true);
    setMessage('');
    const invalid = validateFields(fields, products, product?.id);
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLElement>(`#${firstInvalid}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      await load(product ? `/products/${product.id}` : '/products', {
        method: product ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fields),
      });
      router.push(`/products?notice=${product ? 'updated' : 'created'}`);
    } catch (error) {
      setMessage(displayError(error));
      setSaving(false);
    }
  }

  function accessibility(field: keyof ProductFields) {
    return { id: field, required: true, 'aria-invalid': !!errors[field], 'aria-describedby': errors[field] ? `${field}-error` : undefined };
  }

  function fieldError(field: keyof ProductFields) {
    return errors[field] && <span className="field-error" role="alert" id={`${field}-error`}>{errors[field]}</span>;
  }

  return <>
    <h1>{product ? 'Editar producto' : 'Nuevo producto'}</h1>
    <form className="catalog-panel product-form" onSubmit={submit} noValidate>
      <div><label htmlFor="upcDescription">Descripción</label>
        <input {...accessibility('upcDescription')} value={fields.upcDescription} disabled={saving}
          onChange={(event) => change('upcDescription', event.target.value)} />
        {fieldError('upcDescription')}
      </div>
      <div><label htmlFor="upcCode">UPC</label>
        <input {...accessibility('upcCode')} value={fields.upcCode} disabled={saving} inputMode="numeric"
          onChange={(event) => change('upcCode', event.target.value)} />
        {fieldError('upcCode')}
      </div>
      <div><label htmlFor="categoryCode">Categoría</label>
        <select {...accessibility('categoryCode')} value={fields.categoryCode} disabled={saving || !categories.data}
          onChange={(event) => change('categoryCode', event.target.value)}>
          <option value="">Selecciona una categoría</option>
          {categories.data?.map(({ code }) => <option key={code}>{code}</option>)}
        </select>
        {categories.error
          ? <CatalogErrorMessage message={categories.error} retry={categories.retry} />
          : !categories.data && <p role="status">Cargando categorías…</p>}
        {fieldError('categoryCode')}
      </div>
      <div><label htmlFor="subCategoryCode">Subcategoría</label>
        <select {...accessibility('subCategoryCode')} value={fields.subCategoryCode} disabled={saving || !subcategories.data}
          onChange={(event) => change('subCategoryCode', event.target.value)}>
          <option value="">Selecciona una subcategoría</option>
          {subcategories.data?.map(({ code }) => <option key={code}>{code}</option>)}
        </select>
        {subcategories.error
          ? <CatalogErrorMessage message={subcategories.error} retry={subcategories.retry} />
          : fields.categoryCode && !subcategories.data && <p role="status">Cargando subcategorías…</p>}
        {fieldError('subCategoryCode')}
      </div>
      {product && <ProductAudit product={product} />}
      {message && <CatalogErrorMessage message={message} />}
      <div className="catalog-actions">
        <button disabled={saving || !categories.data || (!!fields.categoryCode && !subcategories.data)}>
          {saving ? 'Guardando…' : 'Guardar producto'}
        </button>
        <Link className="button secondary" href={product ? `/products/${product.id}` : '/products'}>Cancelar</Link>
      </div>
    </form>
  </>;
}
