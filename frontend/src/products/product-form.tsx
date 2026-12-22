import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { displayError, useCatalogQuery } from '../catalog-client';
import type { CatalogCode, LoadCatalog, Product, ProductFields, ProductPage } from '../catalog-client';
import ui from '../ui.module.css';
import { CatalogErrorMessage } from './catalog-error-message';
import { ProductAudit } from './product-audit';
import styles from './products.module.css';

function validateFields(fields: ProductFields) {
  const errors: Partial<Record<keyof ProductFields, string>> = {};
  if (!fields.upcDescription.trim()) errors.upcDescription = 'Escribe una descripción.';
  if (!/^[0-9]{12}$/.test(fields.upcCode)) errors.upcCode = 'El UPC debe tener doce dígitos.';
  if (!fields.categoryCode) errors.categoryCode = 'Selecciona una categoría.';
  if (!fields.subCategoryCode) errors.subCategoryCode = 'Selecciona una subcategoría.';
  return errors;
}

export function ProductForm({ load, product }: { load: LoadCatalog; product?: Product }) {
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
  const errors = submitted ? validateFields(fields) : {};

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
    const invalid = validateFields(fields);
    const firstInvalid = Object.keys(invalid)[0];
    if (firstInvalid) {
      event.currentTarget.querySelector<HTMLElement>(`#${firstInvalid}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      if (fields.upcCode !== product?.upcCode) {
        const query = new URLSearchParams({ upcCode: fields.upcCode, pageSize: '1' });
        const response = await load(`/products?${query}`);
        const { total }: ProductPage = await response.json();
        if (total > 0) {
          setMessage('Ya existe un producto con este UPC.');
          setSaving(false);
          return;
        }
      }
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
    return {
      className: ui.field, id: field, required: true, 'aria-invalid': !!errors[field],
      'aria-describedby': errors[field] ? `${field}-error` : undefined,
    };
  }

  function fieldError(field: keyof ProductFields) {
    return errors[field] && <span className={styles.fieldError} role="alert" id={`${field}-error`}>{errors[field]}</span>;
  }

  return <>
    <h1>{product ? 'Editar producto' : 'Nuevo producto'}</h1>
    <form className={`${styles.panel} ${styles.form}`} onSubmit={submit} noValidate>
      <div><label className={ui.label} htmlFor="upcDescription">Descripción</label>
        <input {...accessibility('upcDescription')} value={fields.upcDescription} disabled={saving}
          onChange={(event) => change('upcDescription', event.target.value)} />
        {fieldError('upcDescription')}
      </div>
      <div><label className={ui.label} htmlFor="upcCode">UPC</label>
        <input {...accessibility('upcCode')} value={fields.upcCode} disabled={saving} inputMode="numeric"
          onChange={(event) => change('upcCode', event.target.value)} />
        {fieldError('upcCode')}
      </div>
      <div><label className={ui.label} htmlFor="categoryCode">Categoría</label>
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
      <div><label className={ui.label} htmlFor="subCategoryCode">Subcategoría</label>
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
      <div className={styles.actions}>
        <button className={ui.button} disabled={saving || !categories.data || (!!fields.categoryCode && !subcategories.data)}>
          {saving ? 'Guardando…' : 'Guardar producto'}
        </button>
        <Link className={`${ui.button} ${ui.secondary}`} href={product ? `/products/${product.id}` : '/products'}>Cancelar</Link>
      </div>
    </form>
  </>;
}
