import { NextRequest } from 'next/server';
import {
  accessFrom, callApi, checkOrigin, clearSession, errorJson, issueCookies, refreshFrom, relay,
} from '../../../../src/session-server';

type Route = { params: Promise<{ action: string }> };

export async function GET(request: NextRequest, { params }: Route) {
  if ((await params).action !== 'session') return errorJson(404, 'Operación no encontrada');
  const access = accessFrom(request);
  if (!access) return errorJson(401, 'Sesión no válida');
  return relay(await callApi('/auth/session', {}, access));
}

export async function POST(request: NextRequest, { params }: Route) {
  const rejected = checkOrigin(request);
  if (rejected) return rejected;
  switch ((await params).action) {
    case 'login':
      return issueCookies(await callApi('/auth/login', { method: 'POST', body: await request.text() }));
    case 'refresh': {
      const refreshToken = refreshFrom(request);
      if (!refreshToken) return errorJson(401, 'Sesión no válida');
      return issueCookies(await callApi('/auth/refresh', { method: 'POST', body: JSON.stringify({ refreshToken }) }));
    }
    case 'logout': {
      const refreshToken = refreshFrom(request);
      if (!refreshToken) return clearSession();
      const result = await callApi('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
      if (result.status === 204 || result.status === 401) return clearSession();
      return relay(result);
    }
    default:
      return errorJson(404, 'Operación no encontrada');
  }
}
