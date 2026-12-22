import { expect, test } from '@playwright/test';
import { demoCredentials, login } from './session-fixtures';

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
  const crossOrigin = await page.request.post('/api/auth/logout', { headers: { Origin: 'https://example.test' } });
  expect(crossOrigin.status()).toBe(403);
  await context.clearCookies({ name: 'upc_access' });
  const renewal = page.waitForResponse((item) => item.url().endsWith('/api/auth/refresh'));
  await page.reload();
  expect((await renewal).status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Productos' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  expect((await context.cookies(`${baseURL}/api/auth/refresh`)).filter(({ name }) => name.startsWith('upc_'))).toEqual([]);
});

test('replacing a session sends the previous browser back to login', async ({ page, browser, baseURL }) => {
  await login(page);
  const other = await browser.newContext({ baseURL });
  try {
    await login(await other.newPage());
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Iniciar sesión' })).toBeVisible();
  } finally {
    await other.close();
  }
});
