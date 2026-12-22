import type { ReactNode } from 'react';
import { ProductsSession } from '../../src/products/products-session';

export default function ProductsLayout({ children }: { children: ReactNode }) {
  return <ProductsSession>{children}</ProductsSession>;
}
