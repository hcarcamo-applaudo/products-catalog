'use client';

import type { SessionUser } from './session-server';

let refreshing: Promise<Response> | undefined;

function lockSession<T>(action: () => Promise<T>): Promise<T> {
  return navigator.locks ? navigator.locks.request('catalog-session', action) : action();
}

export async function readSession(): Promise<Response> {
  return fetch('/api/auth/session', { cache: 'no-store' });
}

export function recoverSession(): Promise<Response> {
  refreshing ??= lockSession(async () => {
    const active = await readSession();
    if (active.status !== 401) return active;
    const refreshed = await fetch('/api/auth/refresh', { method: 'POST' });
    if (refreshed.status !== 401) return refreshed;

    // Another tab may have rotated while this browser was processing the first 401.
    const current = await readSession();
    if (current.status === 401) {
      const cleared = await fetch('/api/auth/logout', { method: 'POST' });
      if (!cleared.ok) return cleared;
    }
    return current;
  }).finally(() => { refreshing = undefined; });
  return refreshing.then((response) => response.clone());
}

export async function signedRequest(url: string, init?: RequestInit): Promise<Response> {
  const result = await fetch(url, { ...init, cache: 'no-store' });
  if (result.status !== 401) return result;
  const restored = await recoverSession();
  if (!restored.ok) return restored;
  return fetch(url, { ...init, cache: 'no-store' });
}

export async function authMessage(response: Response, fallback: string) {
  const type = response.headers.get('content-type');
  if (!type?.includes('application/json')) return fallback;
  const body: { message?: string | string[]; incidentId?: string } = await response.json();
  const message = Array.isArray(body.message) ? body.message.join('; ') : body.message;
  return body.incidentId ? `${message ?? fallback} (${body.incidentId})` : (message ?? fallback);
}

export async function currentUser(): Promise<SessionUser | null> {
  const check = await readSession();
  const result = check.status === 401 ? await recoverSession() : check;
  if (result.status === 401) return null;
  if (!result.ok) throw new Error(await authMessage(result, 'No se pudo verificar la sesión'));
  return result.json();
}

export function signIn(username: string, password: string) {
  return lockSession(() => fetch('/api/auth/login', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }),
  }));
}

export function signOut() {
  return lockSession(() => fetch('/api/auth/logout', { method: 'POST' }));
}
