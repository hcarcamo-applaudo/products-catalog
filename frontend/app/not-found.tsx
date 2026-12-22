import Link from 'next/link';
import { NotFoundMessage } from '../src/not-found-message';
import ui from '../src/ui.module.css';

export default function NotFound() {
  return <main className={ui.shell}>
    <NotFoundMessage />
    <Link className={ui.button} href="/">Ir al inicio</Link>
  </main>;
}
