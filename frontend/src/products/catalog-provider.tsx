import { createContext, useContext, useMemo, useState } from 'react';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import type { PaginationState } from '@tanstack/react-table';
import { useCatalog } from '../catalog-client';
import type { LoadCatalog } from '../catalog-client';
import type { SessionUser } from '../session-server';

const CatalogContext = createContext<{
  admin: boolean;
  load: LoadCatalog;
  pagination: PaginationState;
  setPagination: Dispatch<SetStateAction<PaginationState>>;
} | null>(null);

export function CatalogProvider({ user, endSession, children }: {
  user: SessionUser; endSession: () => void; children: ReactNode;
}) {
  const load = useCatalog(endSession);
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 25 });
  const admin = user.role === 'admin';
  const value = useMemo(() => ({ admin, load, pagination, setPagination }), [admin, load, pagination]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useProductCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error('Falta el contexto del catálogo');
  return catalog;
}
