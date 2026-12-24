"use client";

import { useCallback, useMemo, useState } from "react";

/**
 * Merges a primary RTK Query first page with cursor-loaded pages,
 * automatically resetting appended items when `filterKey` changes.
 */
export function useCursorPagination<TItem extends { id: string }>(
  firstPageItems: TItem[],
  firstPageCursor: string | null | undefined,
  filterKey: string
) {
  const [extra, setExtra] = useState<{
    key: string;
    items: TItem[];
    cursor: string | null;
  } | null>(null);

  const activeExtra = extra && extra.key === filterKey ? extra : null;

  const items = useMemo(() => {
    if (!activeExtra || activeExtra.items.length === 0) {
      return firstPageItems;
    }
    const seen = new Set(firstPageItems.map((item) => item.id));
    const merged = [...firstPageItems];
    for (const item of activeExtra.items) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [firstPageItems, activeExtra]);

  const nextCursor = activeExtra
    ? activeExtra.cursor
    : (firstPageCursor ?? null);

  const appendPage = useCallback(
    (newItems: TItem[], newCursor: string | null) => {
      setExtra((prev) => {
        const baseItems = prev && prev.key === filterKey ? prev.items : [];
        return {
          key: filterKey,
          items: [...baseItems, ...newItems],
          cursor: newCursor,
        };
      });
    },
    [filterKey]
  );

  const reset = useCallback(() => {
    setExtra(null);
  }, []);

  return { items, nextCursor, appendPage, reset };
}
