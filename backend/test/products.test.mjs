import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { EntityNotFoundError } from 'typeorm';
import { Product } from '../dist/catalog/entities/catalog.entities.js';
import { ProductsRepository } from '../dist/products/repositories/products.repository.js';
import { createHttpApp } from './http-app.mjs';

let env;
const product = {
  upcCode: '012345678901', upcDescription: 'Beans', categoryCode: 'A', subCategoryCode: 'X',
};
const utc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const firstPage = (items) => ({ items, total: items.length, page: 1, pageSize: 25 });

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
    const expected = [firstPage([saved]), saved, [{ code: 'A' }, { code: 'B' }], [{ code: 'X' }]];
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
    await http.get('/products').set('Authorization', adminAuth).expect(200, firstPage([saved]));
  } finally {
    await http.delete(`/products/${saved.id}`).set('Authorization', adminAuth).expect(204);
  }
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
      await http.get('/products').set('Authorization', current).expect(200, firstPage([saved]));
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
  ]) {
    await http.post('/products').set('Authorization', auth).send(body).expect(400);
  }
  const clientAudit = { addedBy: 'someone-else', modifiedBy: 'someone-else', dateAdded: null, updatedDate: null };
  const posted = await Promise.all(Array.from({ length: 2 }, () =>
    http.post('/products').set('Authorization', auth).send({ ...product, ...clientAudit, id: '1' })));
  expect(posted.map(({ status }) => status).sort()).toEqual([201, 409]);
  const { body } = posted.find(({ status }) => status === 201);
  expect(BigInt(body.id)).toBeGreaterThan(BigInt(Number.MAX_SAFE_INTEGER));
  expect(body).toMatchObject({ ...product, dateAdded: expect.stringMatching(utc), addedBy: admin.username, updatedDate: null, modifiedBy: null });

  await http.get(`/products/${body.id}/delete`).set('Authorization', auth).expect(404);
  await http.get(`/products/${body.id}`).set('Authorization', managerAuth).expect(200, body);
  await http.get('/products').set('Authorization', managerAuth).expect(200, firstPage([body]));
  await http.get('/products/9223372036854775808').set('Authorization', auth).expect(400);
  await http.put(`/products/${body.id}`).set('Authorization', auth).send({ upcCode: product.upcCode }).expect(400);
  const updated = await http.put(`/products/${body.id}`).set('Authorization', auth)
    .send({ ...product, ...clientAudit, upcDescription: 'Dry beans' }).expect(200);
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

test('returns bounded pages and an exact UPC filter with a consistent total', async () => {
  const { http, db, manager } = env;
  const { authorization } = await login(manager);
  const inserted = await db.getRepository(Product).insert(Array.from({ length: 26 }, (_, index) => ({
    ...product, upcCode: String(index + 1).padStart(12, '0'), addedBy: 'fixture',
  })));
  try {
    const read = (query = '') => http.get(`/products${query}`).set('Authorization', authorization);
    const { body: first } = await read().expect(200);
    expect(first).toMatchObject({ total: 26, page: 1, pageSize: 25 });
    expect(first.items.map(({ id }) => id)).toEqual(inserted.identifiers.slice(0, 25).map(({ id }) => id));
    const lastId = inserted.identifiers[25].id;
    const { body: second } = await read('?page=2').expect(200);
    expect(second).toEqual({
      items: [expect.objectContaining({ id: lastId })], total: 26, page: 2, pageSize: 25,
    });
    await read('?page=3').expect(200, { items: [], total: 26, page: 3, pageSize: 25 });
    const { body: filtered } = await read('?upcCode=000000000026&pageSize=1').expect(200);
    expect(filtered).toEqual({
      items: [expect.objectContaining({ id: lastId, upcCode: '000000000026' })], total: 1, page: 1, pageSize: 1,
    });
    for (const query of ['page=0', 'page=1.5', 'page=1&page=2', 'page=2147483648', 'pageSize=101', 'pageSize=', 'upcCode=123']) {
      await read(`?${query}`).expect(400);
    }
  } finally {
    await db.getRepository(Product).delete(inserted.identifiers.map(({ id }) => id));
  }
});

test('accepts catalog text at the limit and rejects longer body fields and path codes', async () => {
  const { http, db, admin } = env;
  const { authorization } = await login(admin);
  const input = { ...product, upcDescription: 'á'.repeat(255), categoryCode: 'ABC', subCategoryCode: 'ABCDEFG' };
  const { categoryCode, subCategoryCode } = input;
  await db.query('INSERT INTO categories VALUES ($1)', [categoryCode]);
  await db.query('INSERT INTO sub_categories VALUES ($1, $2)', [categoryCode, subCategoryCode]);
  try {
    const { body: saved } = await http.post('/products').set('Authorization', authorization).send(input).expect(201);
    try {
      expect(saved).toMatchObject(input);
      for (const [field, max] of [['upcDescription', 255], ['categoryCode', 3], ['subCategoryCode', 7]]) {
        const { body } = await http.put(`/products/${saved.id}`).set('Authorization', authorization)
          .send({ ...input, [field]: `${input[field]}X` }).expect(400);
        expect(body.message).toContain(`${field} must be shorter than or equal to ${max} characters`);
      }
      await http.get(`/categories/${categoryCode}/subcategories`).set('Authorization', authorization)
        .expect(200, [{ code: subCategoryCode }]);
      const { body } = await http.get(`/categories/${categoryCode}X/subcategories`).set('Authorization', authorization).expect(400);
      expect(body.message).toContain('categoryCode must be shorter than or equal to 3 characters');
    } finally {
      await http.delete(`/products/${saved.id}`).set('Authorization', authorization).expect(204);
    }
  } finally {
    await db.query('DELETE FROM sub_categories WHERE category_code = $1 AND code = $2', [categoryCode, subCategoryCode]);
    await db.query('DELETE FROM categories WHERE code = $1', [categoryCode]);
  }
});

test('maps TypeORM entity-not-found errors to a safe public 404', async () => {
  const { app, http, admin } = env;
  const { authorization } = await login(admin);
  const find = vi.spyOn(app.get(ProductsRepository), 'find')
    .mockRejectedValueOnce(new EntityNotFoundError(Product, { id: 'internal-query-criteria' }));
  try {
    await http.get('/products/1').set('Authorization', authorization).expect(404, {
      statusCode: 404, error: 'Not Found', message: 'Recurso no encontrado',
    });
  } finally {
    find.mockRestore();
  }
});

test('publishes OpenAPI operations and public error examples for every endpoint', async () => {
  const { http } = env;
  const { body: { paths, components } } = await http.get('/docs-json').expect(200);
  expect(components.schemas.ProductInputDto.properties).toMatchObject({
    upcDescription: { maxLength: 255 }, upcCode: { minLength: 12, maxLength: 12 },
    categoryCode: { maxLength: 3 }, subCategoryCode: { maxLength: 7 },
  });
  expect(components.schemas.LoginDto.properties.username.maxLength).toBe(100);
  expect(paths['/categories/{categoryCode}/subcategories'].get.parameters)
    .toContainEqual(expect.objectContaining({ name: 'categoryCode', schema: { type: 'string', maxLength: 3 } }));
  const routes = {
    '/auth/login': { post: [200, 400, 401, 429, 500] },
    '/auth/refresh': { post: [200, 400, 401, 500] },
    '/auth/logout': { post: [204, 400, 500] },
    '/auth/session': { get: [200, 401, 500] },
    '/products': { get: [200, 400, 401, 403, 500], post: [201, 400, 401, 403, 409, 500] },
    '/products/{id}': {
      get: [200, 400, 401, 403, 404, 500],
      put: [200, 400, 401, 403, 404, 409, 500],
      delete: [204, 400, 401, 403, 404, 500],
    },
    '/categories': { get: [200, 401, 403, 500] },
    '/categories/{categoryCode}/subcategories': { get: [200, 400, 401, 403, 500] },
    '/docs': { get: [200] },
    '/docs-json': { get: [200] },
    '/docs-yaml': { get: [200] },
  };
  expect(Object.keys(paths).sort()).toEqual(Object.keys(routes).sort());
  for (const [path, operations] of Object.entries(routes)) {
    expect(Object.keys(paths[path]).sort()).toEqual(Object.keys(operations).sort());
    for (const [method, statuses] of Object.entries(operations)) {
      const { summary, responses, security, requestBody } = paths[path][method];
      expect(summary).toMatch(/\S/);
      const requiresBearer = path === '/auth/session' || /^\/(products|categories)/.test(path);
      expect(security ?? []).toEqual(requiresBearer ? [{ bearer: [] }] : []);
      if (method === 'post' || method === 'put') {
        expect(requestBody.content['application/json'].schema.$ref).toMatch(/^#\/components\/schemas\//);
      }
      expect(Object.keys(responses).map(Number)).toEqual(statuses);
      for (const status of statuses.filter((code) => code >= 400)) {
        const response = responses[status];
        expect(response.description).toMatch(/\S/);
        const examples = Object.values(response.content['application/json'].examples);
        expect(examples.length).toBeGreaterThan(0);
        for (const { value } of examples) {
          expect(value.statusCode).toBe(status);
          expect(value.message).toBeTruthy();
        }
      }
    }
  }

  const missingCredentials = await http.get('/products').expect(401);
  expect(paths['/products'].get.responses[401].content['application/json'].examples.sinCredencial.value)
    .toEqual(missingCredentials.body);
  const invalidSession = await http.get('/auth/session').set('Authorization', 'Bearer invalid').expect(401);
  expect(paths['/auth/session'].get.responses[401].content['application/json'].examples.sesionInvalida.value)
    .toEqual(invalidSession.body);
  await http.get('/docs').expect(200).expect('Content-Type', /text\/html/);
  await http.get('/docs-yaml').expect(200).expect('Content-Type', /text\/yaml/);
});
