import type { ProductScreen } from '../catalog-client';

type ProductRoute = { kind: 'list' } | Exclude<ProductScreen, { kind: 'list' }>;

export function productRoute(parts: string[] = []): ProductRoute | undefined {
  const [id, action] = parts;
  if (!parts.length) return { kind: 'list' };
  if (parts.length === 1 && id === 'new') return { kind: 'create' };
  if (/^[1-9][0-9]{0,18}$/.test(id)) {
    if (parts.length === 1) return { kind: 'detail', id };
    if (parts.length === 2 && action === 'edit') return { kind: 'edit', id };
  }
}
