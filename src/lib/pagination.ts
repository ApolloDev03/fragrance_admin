import { useSyncExternalStore } from 'react';

// v17: rows-per-page is selectable in every admin listing — 20 (default), 25 or 50.
export const PAGE_SIZE_OPTIONS = [20, 25, 50] as const;
export const DEFAULT_PAGE_SIZE = 20;

const STORAGE_KEY = 'fg-admin-page-size';

function isValidSize(n: number): boolean {
  return (PAGE_SIZE_OPTIONS as readonly number[]).includes(n);
}

// One shared value for all listing pages, so the choice sticks while moving around the admin panel.
// It is remembered in the browser (localStorage) purely as a convenience; if storage is unavailable
// the selector still works for the current visit.
let current: number = DEFAULT_PAGE_SIZE;
let loaded = false;
const listeners = new Set<() => void>();

function loadOnce() {
  if (loaded) return;
  loaded = true;
  try {
    const saved = Number(window.localStorage.getItem(STORAGE_KEY));
    if (isValidSize(saved)) current = saved;
  } catch {
    /* storage blocked — keep the default */
  }
}

export function setPageSize(size: number) {
  if (!isValidSize(size)) return;
  loaded = true;
  current = size;
  try {
    window.localStorage.setItem(STORAGE_KEY, String(size));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

// Current rows-per-page for the listing the component is rendering.
// The server render and the first client render both use the default, so there is no hydration mismatch.
export function usePageSize(): number {
  return useSyncExternalStore(
    subscribe,
    () => { loadOnce(); return current; },
    () => DEFAULT_PAGE_SIZE
  );
}

export interface PaginateResult<T> {
  pageItems: T[];
  totalItems: number;
  totalPages: number;
  page: number;
}

export function paginate<T>(items: T[], page: number, pageSize: number = DEFAULT_PAGE_SIZE): PaginateResult<T> {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    pageItems: items.slice(start, start + pageSize),
    totalItems,
    totalPages,
    page: safePage,
  };
}
