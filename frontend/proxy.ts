import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { productRoute } from './src/products/product-route';

export function proxy(request: NextRequest) {
  const parts = request.nextUrl.pathname.replace(/\/$/, '').split('/').slice(2);
  try {
    if (productRoute(parts.map(decodeURIComponent))) return NextResponse.next();
  } catch (error) {
    if (!(error instanceof URIError)) throw error;
  }
  return NextResponse.rewrite(new URL('/404', request.url), { status: 404 });
}

export const config = { matcher: '/products/:path*' };
