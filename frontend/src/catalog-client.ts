'use client';

import { useCallback, useEffect, useState } from 'react';
import { authMessage, signedRequest } from './session-client';

export interface ProductFields {
  upcDescription: string;
  upcCode: string;
  categoryCode: string;
  subCategoryCode: string;
}

export interface Product extends ProductFields {
  id: string;
  dateAdded: string;
  updatedDate: string | null;
  addedBy: string;
  modifiedBy: string | null;
}

export interface ProductPage {
  items: Product[];
  total: number;
  page: number;
  pageSize: number;
}

export type ProductScreen =
  | { kind: 'list'; notice: string; showLastPage: boolean }
  | { kind: 'create' }
  | { kind: 'detail'; id: string }
  | { kind: 'edit'; id: string };

export interface CatalogCode { code: string }

export class CatalogError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

export function useCatalog(endSession: () => void) {
  return useCallback(async (path: string, init?: RequestInit) => {
    const response = await signedRequest(`/api/catalog${path}`, init);
    if (!response.ok) {
      if (response.status === 401) endSession();
      throw new CatalogError(response.status, await authMessage(response, 'No se pudo completar la operación'));
    }
    return response;
  }, [endSession]);
}

export type LoadCatalog = ReturnType<typeof useCatalog>;

export function displayError(error: unknown): string {
  if (error instanceof CatalogError) return error.message;
  return 'No se pudo completar la operación. Vuelve a intentarlo.';
}

type QueryResult<T> = { data: T; error?: never; errorStatus?: never }
  | { error: string; errorStatus?: number; data?: never };

export function useCatalogQuery<T>(load: LoadCatalog, path: string | null) {
  const [result, setResult] = useState<{ path: string; result: QueryResult<T> }>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    load(path, { signal: controller.signal }).then((response) => response.json()).then((data: T) => {
      if (!controller.signal.aborted) setResult({ path, result: { data } });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setResult({ path, result: {
        error: displayError(error),
        errorStatus: error instanceof CatalogError ? error.status : undefined,
      } });
    });
    return () => controller.abort();
  }, [load, path, attempt]);

  const current = result?.path === path ? result?.result : undefined;
  return {
    data: current?.data,
    error: current?.error,
    errorStatus: current?.errorStatus,
    retry: () => { setResult(undefined); setAttempt((value) => value + 1); },
  };
}
