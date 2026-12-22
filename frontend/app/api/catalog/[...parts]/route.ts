import { NextRequest } from 'next/server';
import { accessFrom, callApi, checkOrigin, errorJson, relay } from '../../../../src/session-server';

type Route = { params: Promise<{ parts: string[] }> };

function catalogPath(parts: string[], method: string): string | undefined {
  const [resource, key, child] = parts;
  if (resource === 'products') {
    if (parts.length === 1 && ['GET', 'POST'].includes(method)) return '/products';
    if (parts.length === 2 && key && /^[1-9][0-9]{0,18}$/.test(key) && ['GET', 'PUT', 'DELETE'].includes(method)) {
      return `/products/${encodeURIComponent(key)}`;
    }
  }
  if (resource === 'categories' && method === 'GET') {
    if (parts.length === 1) return '/categories';
    if (parts.length === 3 && child === 'subcategories' && key && key !== '.' && key !== '..') {
      return `/categories/${encodeURIComponent(key)}/subcategories`;
    }
  }
}

async function proxy(request: NextRequest, { params }: Route) {
  const method = request.method;
  if (method !== 'GET') {
    const rejected = checkOrigin(request);
    if (rejected) return rejected;
  }
  const path = catalogPath((await params).parts, method);
  if (!path) return errorJson(404, 'Operación no encontrada');
  const token = accessFrom(request);
  if (!token) return errorJson(401, 'Sesión no válida');
  const body = ['POST', 'PUT'].includes(method) ? await request.text() : undefined;
  const query = method === 'GET' && path === '/products' ? request.nextUrl.search : '';
  return relay(await callApi(`${path}${query}`, { method, body }, token));
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as DELETE };
