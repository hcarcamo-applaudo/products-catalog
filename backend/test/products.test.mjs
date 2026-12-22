import { afterAll, beforeAll, expect, test } from 'vitest';
import { createHttpApp } from './http-app.mjs';

let env;
let auth;
let managerAuth;
const product = {
  upcCode: '012345678901', upcDescription: 'Beans', categoryCode: 'A', subCategoryCode: 'X',
};
const utc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

beforeAll(async () => {
  env = await createHttpApp();
  await env.db.query("INSERT INTO categories VALUES ('A'), ('B')");
  await env.db.query("INSERT INTO sub_categories VALUES ('A', 'X'), ('B', 'Y')");
  await env.db.query('ALTER TABLE products ALTER COLUMN product_id RESTART WITH 9007199254740993');
  auth = `Bearer ${(await env.http.post('/auth/login').send(env.admin).expect(200)).body.accessToken}`;
  managerAuth = `Bearer ${(await env.http.post('/auth/login').send(env.manager).expect(200)).body.accessToken}`;
});
afterAll(async () => { await env?.close(); });

test('protects all routes and never allows a manager to write', async () => {
  const { http } = env;
  for (const path of ['/products', '/products/1', '/categories', '/categories/A/subcategories']) {
    await http.get(path).expect(401);
  }
  for (const [method, path] of [['post', '/products'], ['put', '/products/1'], ['delete', '/products/1']]) {
    await http[method](path).send(product).expect(401);
    await http[method](path).set('Authorization', managerAuth).send(product).expect(403);
  }
  await http.get('/products').set('Authorization', managerAuth).expect(200, []);
  await http.get('/categories').set('Authorization', managerAuth).expect(200, [{ code: 'A' }, { code: 'B' }]);
  await http.get('/categories/A/subcategories').set('Authorization', auth).expect(200, [{ code: 'X' }]);
  const docs = await http.get('/docs-json').expect(200);
  expect(docs.body.paths['/products/{id}'].delete.responses['204']).toBeDefined();
});

test('validates input, resolves a concurrent UPC conflict, and maintains server-side audit and precise IDs', async () => {
  const { http, admin } = env;
  for (const body of [
    { ...product, upcCode: '123' }, { ...product, upcDescription: ' ' },
    { ...product, categoryCode: '' }, { ...product, subCategoryCode: 'Y' },
    { ...product, addedBy: 'someone-else' },
  ]) {
    await http.post('/products').set('Authorization', auth).send(body).expect(400);
  }
  const posted = await Promise.all(Array.from({ length: 2 }, () =>
    http.post('/products').set('Authorization', auth).send(product)));
  expect(posted.map(({ status }) => status).sort()).toEqual([201, 409]);
  const { body } = posted.find(({ status }) => status === 201);
  expect(BigInt(body.id)).toBeGreaterThan(BigInt(Number.MAX_SAFE_INTEGER));
  expect(body).toMatchObject({ ...product, dateAdded: expect.stringMatching(utc), addedBy: admin.username, updatedDate: null, modifiedBy: null });

  await http.get(`/products/${body.id}/delete`).set('Authorization', auth).expect(404);
  await http.get(`/products/${body.id}`).set('Authorization', managerAuth).expect(200, body);
  await http.get('/products').set('Authorization', managerAuth).expect(200, [body]);
  await http.get('/products/9223372036854775808').set('Authorization', auth).expect(400);
  await http.put(`/products/${body.id}`).set('Authorization', auth).send({ upcCode: product.upcCode }).expect(400);
  const updated = await http.put(`/products/${body.id}`).set('Authorization', auth)
    .send({ ...product, upcDescription: 'Dry beans' }).expect(200);
  expect(updated.body).toMatchObject({
    ...body, upcDescription: 'Dry beans', modifiedBy: admin.username, updatedDate: expect.stringMatching(utc),
  });

  await http.delete(`/products/${body.id}`).set('Authorization', auth).expect(204);
  await http.get(`/products/${body.id}`).set('Authorization', auth).expect(404);
  await http.put(`/products/${body.id}`).set('Authorization', auth).send(product).expect(404);
  await http.delete(`/products/${body.id}`).set('Authorization', auth).expect(404);
});

test('returns an incident ID instead of internal diagnostics on unexpected database failures', async () => {
  const { http, db } = env;
  await db.query('ALTER TABLE products RENAME TO temporarily_unavailable');
  try {
    const result = await http.get('/products').set('Authorization', auth).expect(500);
    expect(result.body).toEqual({
      statusCode: 500, message: 'Error inesperado', incidentId: expect.stringMatching(/^[0-9a-f-]{36}$/),
    });
  } finally {
    await db.query('ALTER TABLE temporarily_unavailable RENAME TO products');
  }
});
