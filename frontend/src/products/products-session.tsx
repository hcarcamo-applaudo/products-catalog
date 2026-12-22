'use client';

import type { ReactNode } from 'react';
import { SessionGate } from '../session-gate';
import { CatalogProvider } from './catalog-provider';

export function ProductsSession({ children }: { children: ReactNode }) {
  return <SessionGate>{(user, endSession) =>
    <CatalogProvider key={user.username} user={user} endSession={endSession}>{children}</CatalogProvider>
  }</SessionGate>;
}
