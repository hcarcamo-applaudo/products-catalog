import { randomInt, randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Product, ProductFields } from '../src/catalog-client';
import { demoCredentials, login } from './session-fixtures';

const productsApi = '/api/catalog/products';
const isoUtc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

async function readProducts(page: Page): Promise<Product[]> {
  const response = await page.request.get(productsApi);
  expect(response.status()).toBe(200);
  return response.json();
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
  await openNewProduct(page);
  const alert = page.getByRole('main').getByRole('alert');
  const save = page.getByRole('button', { name: 'Guardar producto' });
  await save.click();
  for (const message of ['Escribe una descripción.', 'El UPC debe tener doce dígitos.',
    'Selecciona una categoría.', 'Selecciona una subcategoría.']) {
    await expect(alert.filter({ hasText: message })).toBeVisible();
  }
  await fillFields(page, { ...existing, upcDescription: description });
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
    const leftover = (await readProducts(page)).find((product) => product.upcCode === upc);
    if (leftover) expect((await page.request.delete(`${productsApi}/${leftover.id}`, { headers: { Origin: baseURL } })).status()).toBe(204);
  }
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
    await expect(alert).toHaveText('Producto no encontrado');
    await page.goto(`/products/${id}`);
    await expect(alert).toHaveText('Producto no encontrado');
  } finally {
    if (exists) expect((await page.request.delete(`${productsApi}/${id}`, { headers: origin })).status()).toBe(204);
  }
});
