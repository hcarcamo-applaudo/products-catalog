import { createContext, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useCatalog } from '../catalog-client';
import type { LoadCatalog, Product } from '../catalog-client';
import type { SessionUser } from '../session-server';

const CatalogContext = createContext<{
  admin: boolean;
  load: LoadCatalog;
  products: Product[];
  setProducts: (products: Product[]) => void;
} | null>(null);

export function CatalogProvider({ user, endSession, children }: {
  user: SessionUser; endSession: () => void; children: ReactNode;
}) {
  const load = useCatalog(endSession);
  const [products, setProducts] = useState<Product[]>([]);
  const admin = user.role === 'admin';
  const value = useMemo(() => ({ admin, load, products, setProducts }), [admin, load, products]);
  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useProductCatalog() {
  const catalog = useContext(CatalogContext);
  if (!catalog) throw new Error('Falta el contexto del catálogo');
  return catalog;
}
