import { NextRequest, NextResponse } from 'next/server';

export interface SessionUser {
  username: string;
  role: 'admin' | 'manager';
}

interface SessionTokens {
  user: SessionUser;
  accessToken: string;
  accessExpiresAt: string;
  refreshToken: string;
  refreshExpiresAt: string;
}

const accessCookie = 'upc_access';
const refreshCookie = 'upc_refresh';
const refreshPath = '/api/auth';

function origin(key: 'APP_ORIGIN' | 'API_ORIGIN', fallback: string): string {
  const value = process.env[key] ?? fallback;
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol) || url.origin !== value) {
    throw new Error(`${key} debe ser un origen HTTP(S) sin ruta`);
  }
  return value;
}

const appOrigin = () => origin('APP_ORIGIN', 'http://127.0.0.1:3001');
const apiOrigin = () => origin('API_ORIGIN', 'http://127.0.0.1:3000');

export function errorJson(status: number, message: string) {
  return NextResponse.json({ statusCode: status, message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function checkOrigin(request: NextRequest): NextResponse | undefined {
  const configured = appOrigin();
  const source = request.headers.get('origin');
  if (source === configured) return;

  const alias = new URL(configured);
  if (alias.hostname === '127.0.0.1') alias.hostname = 'localhost';
  else if (alias.hostname === 'localhost') alias.hostname = '127.0.0.1';

  if (source !== alias.origin) return errorJson(403, 'Origen no permitido');
}

export async function callApi(path: string, init: RequestInit = {}, access?: string): Promise<Response> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set('Content-Type', 'application/json');
  if (access) headers.set('Authorization', `Bearer ${access}`);
  const url = `${apiOrigin()}${path}`;
  try {
    return await fetch(url, { ...init, headers, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10_000) });
  } catch (error) {
    if (!(error instanceof TypeError || (error instanceof DOMException && error.name === 'TimeoutError'))) throw error;
    console.error('No se pudo contactar con la API del catálogo');
    return errorJson(502, 'No se pudo contactar con la API');
  }
}

export function relay(response: Response) {
  return new NextResponse(response.body, {
    status: response.status,
    headers: {
      'Content-Type': response.headers.get('content-type') ?? 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export function accessFrom(request: NextRequest) {
  return request.cookies.get(accessCookie)?.value;
}

export function refreshFrom(request: NextRequest) {
  return request.cookies.get(refreshCookie)?.value;
}

function setCookie(response: NextResponse, name: string, value: string, path: string, expires: Date) {
  response.cookies.set(name, value, {
    path, expires, httpOnly: true, sameSite: 'lax', secure: appOrigin().startsWith('https:'),
  });
}

export function clearSession() {
  const response = new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  setCookie(response, accessCookie, '', '/', new Date(0));
  setCookie(response, refreshCookie, '', refreshPath, new Date(0));
  return response;
}

export async function issueCookies(api: Response) {
  if (!api.ok) return relay(api);
  const { user, accessToken, refreshToken, accessExpiresAt, refreshExpiresAt }: SessionTokens = await api.json();
  const response = NextResponse.json({ username: user.username, role: user.role }, { headers: { 'Cache-Control': 'no-store' } });
  setCookie(response, accessCookie, accessToken, '/', new Date(accessExpiresAt));
  setCookie(response, refreshCookie, refreshToken, refreshPath, new Date(refreshExpiresAt));
  return response;
}
