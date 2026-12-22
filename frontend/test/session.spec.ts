import { expect, test } from '@playwright/test';
import { demoCredentials, login } from './session-fixtures';

test('shows a public 404 for unknown URLs and redirects anonymous users on protected routes', async ({ page }) => {
  const notFound = page.getByRole('heading', { name: 'Página no encontrada' });
  for (const path of ['/ruta-inexistente', '/products/inexistente', '/products/1/accion-inexistente']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(notFound).toBeVisible();
    await expect(page).toHaveURL(path);
  }

  for (const path of ['/products', '/products/new', '/products/1', '/products/1/edit']) {
    await page.goto(path);
    await expect(page).toHaveURL('/login');
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Cerrar sesión' })).toHaveCount(0);
  }
});

test('restores via HttpOnly cookies and renews without a password after access expires', async ({ page, context, baseURL }) => {
  if (!baseURL) throw new Error('Falta el origen de la aplicación');
  const response = await context.request.post('/api/auth/login', {
    headers: { Origin: baseURL }, data: demoCredentials(),
  });
  expect(response.status()).toBe(200);
  expect(Object.keys(await response.json()).sort()).toEqual(['role', 'username']);
  await page.goto('/products');
  await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible();
  const cookies = await context.cookies(`${baseURL}/api/auth/refresh`);
  expect(cookies.filter(({ name }) => name.startsWith('upc_'))).toEqual(expect.arrayContaining([
    expect.objectContaining({ name: 'upc_access', httpOnly: true }),
    expect.objectContaining({ name: 'upc_refresh', httpOnly: true, path: '/api/auth' }),
  ]));
  const wrongPort = new URL(baseURL);
  wrongPort.hostname = 'localhost';
  wrongPort.port = wrongPort.port === '1' ? '2' : '1';
  for (const origin of ['https://example.test', wrongPort.origin]) {
    const crossOrigin = await page.request.post('/api/auth/logout', { headers: { Origin: origin } });
    expect(crossOrigin.status()).toBe(403);
  }
  await context.clearCookies({ name: 'upc_access' });
  const renewal = page.waitForResponse((item) => item.url().endsWith('/api/auth/refresh'));
  await page.reload();
  expect((await renewal).status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  expect((await context.cookies(`${baseURL}/api/auth/refresh`)).filter(({ name }) => name.startsWith('upc_'))).toEqual([]);
});

test('replacing a session works from the local alias and sends the previous browser back to login', async ({ page, browser, baseURL }) => {
  if (!baseURL) throw new Error('Falta el origen de la aplicación');
  const alias = new URL(baseURL);
  if (alias.hostname === '127.0.0.1') alias.hostname = 'localhost';
  else if (alias.hostname === 'localhost') alias.hostname = '127.0.0.1';
  await login(page);
  const other = await browser.newContext({ baseURL: alias.origin });
  try {
    await login(await other.newPage());
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  } finally {
    await other.close();
  }
});
