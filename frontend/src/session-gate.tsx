'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { authMessage, currentUser, signOut } from './session-client';
import type { SessionUser } from './session-server';
import styles from './session-gate.module.css';
import ui from './ui.module.css';

export function SessionGate({ children }: { children: (user: SessionUser, endSession: () => void) => ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(0);
  const [loggingOut, setLoggingOut] = useState(false);
  const endSession = useCallback(() => router.replace('/login'), [router]);

  useEffect(() => {
    let active = true;
    currentUser().then((account) => {
      if (!active) return;
      if (account) setUser(account);
      else router.replace('/login');
    }).catch((error: unknown) => {
      if (active) setMessage(error instanceof Error ? error.message : 'No se pudo verificar la sesión');
    });
    return () => { active = false; };
  }, [checking, router]);

  async function logout() {
    setLoggingOut(true);
    setMessage('');
    try {
      const result = await signOut();
      if (result.ok) {
        setUser(null);
        endSession();
      } else setMessage(await authMessage(result, 'No se pudo cerrar sesión'));
    } catch {
      setMessage('No se pudo contactar al servidor para cerrar sesión');
    } finally {
      setLoggingOut(false);
    }
  }

  if (!user) return <main className={ui.shell}>
    {message
      ? <><p role="alert">{message}</p><button className={ui.button} onClick={() => { setMessage(''); setChecking(checking + 1); }}>Reintentar</button></>
      : <p role="status">Verificando sesión…</p>}
  </main>;

  return <>
    <header className={styles.topbar}>
      <strong>Catálogo UPC</strong>
      <div><span>{user.username} · {user.role}</span>{' '}
        <button className={`${ui.button} ${ui.secondary}`} onClick={logout} disabled={loggingOut}>Cerrar sesión</button></div>
    </header>
    {message && <p className={ui.shell} role="alert">{message}</p>}
    {children(user, endSession)}
  </>;
}
