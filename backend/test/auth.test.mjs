import { afterAll, beforeAll, expect, test, vi } from 'vitest';
import { createHttpApp } from './http-app.mjs';

let env;
beforeAll(async () => { env = await createHttpApp(); });
afterAll(async () => { await env?.close(); });

test('signs in both seeded accounts and gives the same unauthorized result for invalid credentials', async () => {
  const { http, admin, manager } = env;
  const unknown = await http.post('/auth/login').send({ ...admin, username: 'absent@example.test' }).expect(401);
  const wrong = await http.post('/auth/login').send({ ...admin, password: 'not-the-seeded-value' }).expect(401);
  expect(unknown.body).toEqual(wrong.body);
  await http.get('/auth/session').expect(401).expect('WWW-Authenticate', 'Bearer');
  await http.get('/auth/session').set('Authorization', 'Basic invalid').expect(401);
  await http.get('/auth/session').set('Authorization', 'Bearer invalid').expect(401);

  for (const [account, role] of [[admin, 'admin'], [manager, 'manager']]) {
    const { body } = await http.post('/auth/login').send({ ...account, role: 'admin' }).expect(200).expect('Cache-Control', 'no-store');
    expect(body.user).toEqual({ username: account.username, role });
    const [header, token] = body.accessToken.split('.').slice(0, 2).map((part) => JSON.parse(Buffer.from(part, 'base64url').toString()));
    expect(header.alg).toBe('HS256');
    expect(token.exp - token.iat).toBe(15 * 60);
    expect(token.role).toBe(role);
    expect(Date.parse(body.refreshExpiresAt) - token.iat * 1000).toBeGreaterThanOrEqual(5 * 86_400_000);
    await http.get('/auth/session').set('Authorization', `Bearer ${body.accessToken}`).expect(200, body.user);
  }
  const docs = await http.get('/docs-json').expect(200);
  expect(docs.body.paths['/auth/login'].post.responses['200']).toBeDefined();
});

test('replaces concurrent logins, rotates refresh once without extending it and revokes immediately', async () => {
  const { http, admin, db } = env;
  const responses = await Promise.all([http.post('/auth/login').send(admin), http.post('/auth/login').send(admin)]);
  expect(responses.map(({ status }) => status)).toEqual([200, 200]);
  const states = await Promise.all(responses.map(({ body }) =>
    http.get('/auth/session').set('Authorization', `Bearer ${body.accessToken}`)));
  expect(states.map(({ status }) => status).sort()).toEqual([200, 401]);
  const winner = states.findIndex(({ status }) => status === 200);
  const active = responses[winner].body;
  const prior = responses[1 - winner].body;
  await http.post('/auth/refresh').send({ refreshToken: prior.refreshToken }).expect(401);
  await http.post('/auth/logout').send({ refreshToken: prior.refreshToken }).expect(204);

  const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse(active.accessExpiresAt) + 1000);
  try {
    await http.get('/auth/session').set('Authorization', `Bearer ${active.accessToken}`).expect(401);
  } finally {
    clock.mockRestore();
  }
  const rotations = await Promise.all(
    Array.from({ length: 2 }, () => http.post('/auth/refresh').send({ refreshToken: active.refreshToken, role: 'admin' })),
  );
  expect(rotations.map(({ status }) => status).sort()).toEqual([200, 401]);
  const next = rotations.find(({ status }) => status === 200).body;
  expect(next.refreshExpiresAt).toBe(active.refreshExpiresAt);
  expect(next.refreshToken).not.toBe(active.refreshToken);
  expect(await db.query('SELECT refresh_hash FROM auth_sessions WHERE refresh_hash = $1', [next.refreshToken])).toEqual([]);

  await http.post('/auth/logout').send({ refreshToken: next.refreshToken }).expect(204);
  await http.get('/auth/session').set('Authorization', `Bearer ${next.accessToken}`).expect(401);
  await http.post('/auth/refresh').send({ refreshToken: next.refreshToken }).expect(401);
});

test('validates the 100-character username boundary before checking credentials', async () => {
  const { http, admin } = env;
  const domain = `${'a'.repeat(30)}.test`;
  await http.post('/auth/login').send({ ...admin, username: `${'u'.repeat(64)}@${domain}` }).expect(401);
  const { body } = await http.post('/auth/login').send({ ...admin, username: `${'u'.repeat(64)}@x${domain}` }).expect(400);
  expect(body.message).toContain('username must be shorter than or equal to 100 characters');
});

test('disallows renewal at the original session deadline', async () => {
  const { http, manager, db } = env;
  const { body } = await http.post('/auth/login').send(manager).expect(200);
  await db.query("UPDATE auth_sessions SET expires_at = now() - interval '1 minute'");
  await http.post('/auth/refresh').send({ refreshToken: body.refreshToken }).expect(401);
  await http.get('/auth/session').set('Authorization', `Bearer ${body.accessToken}`).expect(401);
});
