import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { createHttpApp } from './http-app.mjs';

let env;
const product = {
  upcCode: '012345678901', upcDescription: 'Beans', categoryCode: 'A', subCategoryCode: 'X',
};
const utc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

beforeAll(async () => {
  env = await createHttpApp();
  await env.db.query("INSERT INTO categories VALUES ('A'), ('B')");
  await env.db.query("INSERT INTO sub_categories VALUES ('A', 'X'), ('B', 'Y')");
  await env.db.query('ALTER TABLE products ALTER COLUMN product_id RESTART WITH 9007199254740993');
});
afterAll(async () => { await env?.close(); });

async function login(account) {
  const { body } = await env.http.post('/auth/login').send(account).expect(200);
  return { ...body, authorization: `Bearer ${body.accessToken}` };
}

const readPaths = (id) => ['/products', `/products/${id}`, '/categories', '/categories/A/subcategories'];
const writes = (id) => [
  ['post', '/products', { ...product, upcCode: '012345678902' }],
  ['put', `/products/${id}`, { ...product, upcDescription: 'Changed' }],
  ['delete', `/products/${id}`],
];

async function expectCatalogDenied(id, status, authorization) {
  for (const [method, path, payload] of [...readPaths(id).map((path) => ['get', path]), ...writes(id)]) {
    const request = env.http[method](path);
    if (authorization) request.set('Authorization', authorization);
    if (payload) request.send(payload);
    await request.expect(status);
  }
}

test('gives both roles the same reads and rejects manager writes without changing an existing product', async () => {
  const { http, db, admin, manager } = env;
  const { authorization: adminAuth } = await login(admin);
  const { authorization: managerAuth } = await login(manager);
  const { body: saved } = await http.post('/products').set('Authorization', adminAuth).send(product).expect(201);

  try {
    const expected = [[saved], saved, [{ code: 'A' }, { code: 'B' }], [{ code: 'X' }]];
    for (const [index, path] of readPaths(saved.id).entries()) {
      await http.get(path).set('Authorization', adminAuth).expect(200, expected[index]);
      await http.get(path).set('Authorization', managerAuth).expect(200, expected[index]);
    }
    for (const [method, path, payload] of writes(saved.id)) {
      const request = http[method](path).set('Authorization', managerAuth);
      if (payload) request.send(payload);
      await request.expect(403);
    }
    await http.put(`/products/${saved.id}`).set('Authorization', managerAuth).set('X-Role', 'admin')
      .send({ ...product, upcDescription: 'Changed', role: 'admin' }).expect(403);

    await db.query("INSERT INTO roles (role_name) VALUES ('viewer')");
    await db.query("UPDATE users SET role_id = (SELECT role_id FROM roles WHERE role_name = 'viewer') WHERE username = $1", [manager.username]);
    try {
      await expectCatalogDenied(saved.id, 403, managerAuth);
    } finally {
      await db.query("UPDATE users SET role_id = (SELECT role_id FROM roles WHERE role_name = 'manager') WHERE username = $1", [manager.username]);
    }
    await http.get('/products').set('Authorization', adminAuth).expect(200, [saved]);
  } finally {
    await http.delete(`/products/${saved.id}`).set('Authorization', adminAuth).expect(204);
  }

  const docs = await http.get('/docs-json').expect(200);
  expect(docs.body.paths['/products/{id}'].delete.responses['204']).toBeDefined();
});

test('denies catalog reads and writes without a credential or with an expired or revoked session', async () => {
  const { http, admin } = env;
  const { authorization, accessExpiresAt, refreshToken } = await login(admin);
  const { body: saved } = await http.post('/products').set('Authorization', authorization).send(product).expect(201);
  try {
    await expectCatalogDenied(saved.id, 401);

    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse(accessExpiresAt) + 1000);
    try {
      await expectCatalogDenied(saved.id, 401, authorization);
    } finally {
      clock.mockRestore();
    }

    await http.get(`/products/${saved.id}`).set('Authorization', authorization).expect(200, saved);
    await http.post('/auth/logout').send({ refreshToken }).expect(204);
    await expectCatalogDenied(saved.id, 401, authorization);
  } finally {
    const { authorization: current } = await login(admin);
    try {
      await http.get('/products').set('Authorization', current).expect(200, [saved]);
    } finally {
      await http.delete(`/products/${saved.id}`).set('Authorization', current).expect(204);
    }
  }
});

test('validates input, resolves a concurrent UPC conflict, and maintains server-side audit and precise IDs', async () => {
  const { http, admin, manager } = env;
  const { authorization: auth } = await login(admin);
  const { authorization: managerAuth } = await login(manager);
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
  const { http, db, admin } = env;
  const { authorization: auth } = await login(admin);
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
