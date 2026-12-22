import { randomInt, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Product, ProductFields, ProductPage } from '../src/catalog-client';
import { demoCredentials, login } from './session-fixtures';

const productsApi = '/api/catalog/products';
const isoUtc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

async function readProductPage(page: Page, params: Record<string, number | string> = {}): Promise<ProductPage> {
  const response = await page.request.get(productsApi, { params });
  expect(response.status()).toBe(200);
  return response.json();
}

async function readProducts(page: Page) {
  return (await readProductPage(page)).items;
}

function unusedUpc(products: Product[]) {
  let upc: string;
  do upc = `0${randomInt(100_000_000_000).toString().padStart(11, '0')}`;
  while (products.some((product) => product.upcCode === upc));
  return upc;
}

async function openNewProduct(page: Page) {
  await expect(page.getByRole('table')).toBeVisible();
  await page.getByRole('link', { name: 'Nuevo producto' }).click();
  await expect(page.getByRole('heading', { name: 'Nuevo producto' })).toBeVisible();
}

async function fillFields(page: Page, fields: ProductFields) {
  await page.getByLabel('Descripción').fill(fields.upcDescription);
  await page.getByLabel('UPC', { exact: true }).fill(fields.upcCode);
  await page.getByLabel('Categoría', { exact: true }).selectOption(fields.categoryCode);
  await page.getByLabel('Subcategoría', { exact: true }).selectOption(fields.subCategoryCode);
}

test('admin validates, creates, edits without changing UPC and confirms deletion', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Falta el origen de la aplicación');
  await login(page);
  const products = await readProducts(page);
  expect(products.length).toBeGreaterThan(0);
  const [existing] = products;
  const upc = unusedUpc(products);
  const description = `Producto E2E ${randomUUID()}`;
  const changed = `${description} editado`;
  const admin = demoCredentials().username;
  const mutations: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith(productsApi) && request.method() !== 'GET') mutations.push(request.method());
  });
  await expect(page.getByRole('row')).toHaveCount(products.length + 1);
  const { items: [offPageProduct] } = await readProductPage(page, { page: 2 });
  await openNewProduct(page);
  const alert = page.getByRole('main').getByRole('alert');
  const save = page.getByRole('button', { name: 'Guardar producto' });
  await save.click();
  for (const message of ['Escribe una descripción.', 'El UPC debe tener doce dígitos.',
    'Selecciona una categoría.', 'Selecciona una subcategoría.']) {
    await expect(alert.filter({ hasText: message })).toBeVisible();
  }
  await fillFields(page, { ...offPageProduct, upcDescription: description });
  await save.click();
  await expect(alert).toHaveText('Ya existe un producto con este UPC.');
  expect(mutations).toEqual([]);

  const category = page.getByLabel('Categoría', { exact: true });
  const subcategory = page.getByLabel('Subcategoría', { exact: true });
  const anotherCategory = products.find((product) => product.categoryCode !== existing.categoryCode);
  if (!anotherCategory) throw new Error('La prueba requiere dos categorías con productos');
  await category.selectOption(anotherCategory.categoryCode);
  await expect(subcategory).toBeEnabled();
  await expect(subcategory).toHaveValue('');
  await fillFields(page, { ...existing, upcDescription: description, upcCode: upc });

  const originCheck = await page.request.post(productsApi, {
    headers: { Origin: 'https://example.test' },
    data: { upcDescription: description, upcCode: upc, categoryCode: existing.categoryCode, subCategoryCode: existing.subCategoryCode },
  });
  expect(originCheck.status()).toBe(403);

  try {
    await save.click();
    await expect(page.getByRole('status')).toHaveText('Producto creado.');
    const row = page.getByRole('row').filter({ hasText: upc });
    await expect(row.getByRole('cell')).toHaveText([
      description, upc, existing.categoryCode, existing.subCategoryCode, isoUtc, '—',
    ]);
    await row.getByRole('link').click();
    const audit = page.getByRole('region', { name: 'Auditoría' });
    const created = audit.locator('time').first();
    await expect(created).toHaveText(isoUtc);
    const addedAt = await created.innerText();
    await expect(audit.getByText(admin, { exact: true })).toBeVisible();
    await expect(audit.getByLabel('Sin valor')).toHaveCount(2);

    await page.getByRole('link', { name: 'Editar producto' }).click();
    await expect(audit.getByText(admin, { exact: true })).toBeVisible();
    await expect(page.getByLabel('UPC', { exact: true })).toHaveValue(upc);
    await page.getByLabel('Descripción').fill(changed);
    const edit = page.waitForRequest((request) => request.method() === 'PUT' && request.url().includes(productsApi));
    await save.click();
    expect((await edit).postDataJSON()).toEqual({
      upcDescription: changed, upcCode: upc, categoryCode: existing.categoryCode, subCategoryCode: existing.subCategoryCode,
    });
    await expect(page.getByRole('status')).toHaveText('Producto actualizado.');
    await expect(row.getByRole('cell')).toHaveText([
      changed, upc, existing.categoryCode, existing.subCategoryCode, addedAt, isoUtc,
    ]);
    await row.getByRole('link').click();
    await expect(audit.getByText(admin, { exact: true })).toHaveCount(2);
    await expect(created).toHaveAttribute('datetime', addedAt);

    const remove = page.getByRole('button', { name: 'Eliminar producto' });
    page.once('dialog', (dialog) => dialog.dismiss());
    await remove.click();
    await expect(page.getByRole('heading', { name: changed })).toBeVisible();
    expect(mutations).toEqual(['POST', 'PUT']);

    page.once('dialog', (dialog) => dialog.accept());
    await remove.click();
    await expect(page.getByRole('status')).toHaveText('Producto eliminado.');
    await expect(row).toHaveCount(0);
    expect(mutations).toEqual(['POST', 'PUT', 'DELETE']);
  } finally {
    const { items: [leftover] } = await readProductPage(page, { upcCode: upc });
    if (leftover) expect((await page.request.delete(`${productsApi}/${leftover.id}`, { headers: { Origin: baseURL } })).status()).toBe(204);
  }
});

test('loads numbered pages from the API and jumps directly to the last page', async ({ page }) => {
  await login(page, 'MANAGER');
  const first = await readProductPage(page);
  const pageCount = Math.ceil(first.total / first.pageSize);
  expect(pageCount).toBeGreaterThan(2);
  const nav = page.getByRole('navigation', { name: 'Paginación del catálogo' });
  const rows = page.getByRole('table').locator('tbody tr');
  const previous = nav.getByRole('button', { name: 'Anterior' });
  const next = nav.getByRole('button', { name: 'Siguiente' });
  const expectPage = async (number: number) => {
    const { items } = await readProductPage(page, { page: number });
    await expect(nav.getByText(`Página ${number} de ${pageCount} · Total: ${first.total}`)).toBeVisible();
    await expect(rows).toHaveCount(items.length);
    await expect(page.locator('tbody tr td:nth-child(2)')).toHaveText(items.map(({ upcCode }) => upcCode));
  };
  await expectPage(1);
  await expect(previous).toBeDisabled();
  await next.click();
  await expectPage(2);
  await previous.click();
  await expectPage(1);
  await nav.getByLabel('Ir a la página').fill(String(pageCount));
  await nav.getByRole('button', { name: 'Ir', exact: true }).click();
  await expectPage(pageCount);
  await expect(next).toBeDisabled();
});

test('keeps the form on a database conflict and shows incidents and missing products', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('Falta el origen de la aplicación');
  await login(page);
  const products = await readProducts(page);
  const [example] = products;
  const fields = {
    upcDescription: 'Otro escritor', upcCode: unusedUpc(products),
    categoryCode: example.categoryCode, subCategoryCode: example.subCategoryCode,
  };
  const origin = { Origin: baseURL };
  await openNewProduct(page);
  await fillFields(page, { ...fields, upcDescription: 'Cambios sin guardar' });
  const otherWriter = await page.request.post(productsApi, { headers: origin, data: fields });
  expect(otherWriter.status()).toBe(201);
  const { id }: Product = await otherWriter.json();
  let exists = true;

  try {
    const alert = page.getByRole('main').getByRole('alert');
    const save = page.getByRole('button', { name: 'Guardar producto' });
    await page.route((url) => url.pathname === productsApi && url.searchParams.get('upcCode') === fields.upcCode,
      (route) => route.fulfill({ json: { items: [], total: 0, page: 1, pageSize: 1 } }), { times: 2 });
    const conflict = page.waitForResponse((item) => item.url().endsWith(productsApi) && item.request().method() === 'POST');
    await save.click();
    expect((await conflict).status()).toBe(409);
    await expect(alert).toHaveText('El UPC ya existe');
    await expect(page.getByLabel('Descripción')).toHaveValue('Cambios sin guardar');

    const incidentId = randomUUID();
    await page.route(`**${productsApi}`, (route) => route.fulfill({
      status: 500, json: { statusCode: 500, message: 'Error inesperado', incidentId },
    }), { times: 1 });
    await save.click();
    await expect(alert).toHaveText(`Error inesperado (${incidentId})`);
    await expect(page.getByLabel('UPC', { exact: true })).toHaveValue(fields.upcCode);

    await page.goto(`/products/${id}`);
    await expect(page.getByRole('heading', { name: fields.upcDescription })).toBeVisible();
    expect((await page.request.delete(`${productsApi}/${id}`, { headers: origin })).status()).toBe(204);
    exists = false;
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Eliminar producto' }).click();
    await expect(alert).toHaveText('Producto no encontrado');
    await expect(page).toHaveURL(`/products/${id}`);
    await page.goto(`/products/${id}/edit`);
    await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible();
    await expect(alert).toHaveText('Producto no encontrado');
    await page.goto(`/products/${id}`);
    await expect(page.getByRole('heading', { name: 'Página no encontrada' })).toBeVisible();
    await expect(alert).toHaveText('Producto no encontrado');
  } finally {
    if (exists) expect((await page.request.delete(`${productsApi}/${id}`, { headers: origin })).status()).toBe(204);
  }
});

test('manager sees the same catalog and detail as admin without access to write controls or forms', async ({ page }) => {
  const signIn = page.getByRole('heading', { name: 'Iniciar sesión' });
  await page.goto('/products');
  await expect(signIn).toBeVisible();

  await login(page, 'MANAGER');
  const products = await readProducts(page);
  const [product] = products;
  if (!product) throw new Error('La prueba requiere un catálogo con productos');
  const table = page.getByRole('table');
  const rows = table.getByRole('row');
  await expect(table.getByRole('columnheader')).toHaveText([
    'Descripción', 'UPC', 'Categoría', 'Subcategoría', 'Fecha de alta (UTC)', 'Fecha de modificación (UTC)',
  ]);
  await expect(rows).toHaveCount(products.length + 1);
  const managerRows = await rows.allTextContents();
  const create = page.getByRole('link', { name: 'Nuevo producto' });
  const edit = page.getByRole('link', { name: 'Editar producto' });
  const remove = page.getByRole('button', { name: 'Eliminar producto' });
  const save = page.getByRole('button', { name: 'Guardar producto' });
  await expect(create).toHaveCount(0);

  const row = rows.filter({ has: page.getByRole('cell', { name: product.upcCode, exact: true }) });
  await expect(row.getByRole('cell')).toHaveText([
    product.upcDescription, product.upcCode, product.categoryCode, product.subCategoryCode,
    product.dateAdded, product.updatedDate ?? '—',
  ]);
  await row.getByRole('link').click();
  const detail = page.getByRole('region', { name: 'Datos del producto' });
  const detailValues = [
    product.upcCode, product.categoryCode, product.subCategoryCode, product.dateAdded,
    product.addedBy, product.updatedDate ?? '—', product.modifiedBy ?? '—',
  ];
  await expect(detail.locator('dd')).toHaveText(detailValues);
  await expect(edit).toHaveCount(0);
  await expect(remove).toHaveCount(0);

  for (const path of ['/products/new', `/products/${product.id}/edit`]) {
    await page.goto(path);
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { name: 'Acceso restringido' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('alert')).toHaveText('Tu cuenta solo puede consultar productos.');
    await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
    await expect(save).toHaveCount(0);
    await expect(page.getByLabel('Descripción')).toHaveCount(0);
  }

  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(signIn).toBeVisible();
  await page.goto(`/products/${product.id}/edit`);
  await expect(signIn).toBeVisible();
  await expect(save).toHaveCount(0);

  await login(page);
  await expect(rows).toHaveText(managerRows);
  await expect(create).toBeVisible();
  await row.getByRole('link').click();
  await expect(detail.locator('dd')).toHaveText(detailValues);
  await expect(edit).toBeVisible();
  await expect(remove).toBeVisible();
  await edit.click();
  await expect(save).toBeEnabled();
  await page.getByRole('link', { name: 'Volver al catálogo' }).click();
  await openNewProduct(page);
  await expect(save).toBeEnabled();
});

test('shows the forbidden page when the API denies reading a product without ending the session', async ({ page }) => {
  await login(page);
  const [product] = await readProducts(page);
  const path = `/products/${product.id}`;
  await page.route(`**${productsApi}/${product.id}`, (route) => route.fulfill({
    status: 403, json: { statusCode: 403, message: 'Rol no autorizado' },
  }), { times: 1 });
  await page.goto(path);
  await expect(page.getByRole('heading', { name: 'Acceso restringido' })).toBeVisible();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Rol no autorizado');
  await expect(page).toHaveURL(path);
  await page.getByRole('link', { name: 'Volver al catálogo' }).click();
  await expect(page.getByRole('table')).toBeVisible();
});

test('shows a write denial without a successful save or session recovery', async ({ page }) => {
  await login(page);
  const [product] = await readProducts(page);
  if (!product) throw new Error('La prueba requiere un catálogo con productos');
  const editPath = `/products/${product.id}/edit`;
  await page.goto(editPath);
  const description = page.getByLabel('Descripción');
  await expect(description).toHaveValue(product.upcDescription);
  await description.fill('Edición no autorizada');
  const save = page.getByRole('button', { name: 'Guardar producto' });
  await expect(save).toBeEnabled();

  const requests: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith('/api/auth/') || request.method() === 'PUT') requests.push(path);
  });
  const target = `${productsApi}/${product.id}`;
  await page.route(`**${target}`, (route) => route.fulfill({
    status: 403, json: { statusCode: 403, message: 'Rol no autorizado' },
  }), { times: 1 });
  await save.click();

  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Rol no autorizado');
  await expect(page).toHaveURL(editPath);
  await expect(description).toHaveValue('Edición no autorizada');
  await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toBeVisible();
  await expect(save).toBeEnabled();
  expect(requests).toEqual([target]);
  expect((await readProducts(page)).find(({ id }) => id === product.id)).toEqual(product);
});
