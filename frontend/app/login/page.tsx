'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { authMessage, signIn } from '../../src/session-client';
import ui from '../../src/ui.module.css';
import styles from './login.module.css';

export default function Login() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      const result = await signIn(String(form.get('username')), String(form.get('password')));
      if (!result.ok) setMessage(await authMessage(result, 'No se pudo iniciar sesión'));
      else router.replace('/products');
    } catch (error) {
      setMessage(error instanceof TypeError ? 'No se pudo conectar con el servidor' : 'No se pudo iniciar sesión');
    } finally {
      setBusy(false);
    }
  }

  return <main className={styles.login}>
    <span className={styles.eyebrow}>UPC / Catálogo</span>
    <h1>Iniciar sesión</h1>
    <p>Accede al catálogo de productos con tu cuenta.</p>
    <form onSubmit={submit}>
      <label className={ui.label}>Usuario <input className={ui.field} name="username" type="email" autoComplete="username" required /></label>
      <label className={ui.label}>Contraseña <input className={ui.field} name="password" type="password" autoComplete="current-password" required maxLength={128} /></label>
      {message && <p role="alert">{message}</p>}
      <button className={ui.button} type="submit" disabled={busy}>{busy ? 'Ingresando…' : 'Ingresar'}</button>
    </form>
  </main>;
}
