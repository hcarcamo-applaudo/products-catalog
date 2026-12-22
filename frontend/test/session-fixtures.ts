import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

export function demoCredentials(role: 'ADMIN' | 'MANAGER' = 'ADMIN') {
  const username = process.env[`SEED_${role}_USERNAME`];
  const password = process.env[`SEED_${role}_PASSWORD`];
  if (!username || !password) throw new Error('Configura las cuentas de prueba en .env antes de ejecutar Playwright');
  return { username, password };
}

export async function login(page: Page, role: 'ADMIN' | 'MANAGER' = 'ADMIN') {
  const { username, password } = demoCredentials(role);
  await page.goto('/login');
  await page.getByLabel('Usuario').fill(username);
  await page.getByLabel('Contraseña').fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('heading', { name: 'Productos', exact: true })).toBeVisible();
}
