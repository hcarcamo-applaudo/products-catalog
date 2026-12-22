'use client';

import { SessionGate } from '../../src/session-gate';

export default function Products() {
  return <SessionGate>{() => <main className="shell"><h1>Productos</h1></main>}</SessionGate>;
}
