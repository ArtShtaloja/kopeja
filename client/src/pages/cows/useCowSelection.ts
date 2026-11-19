import { useCallback, useMemo, useState } from 'react';

export interface CowSelection {
  /** Selected cow ids (kept across pages and filter changes). */
  ids: number[];
  has: (id: number) => boolean;
  toggle: (id: number) => void;
  /** Select (true) or deselect (false) several cows at once. */
  setMany: (ids: number[], selected: boolean) => void;
  clear: () => void;
  count: number;
}

/** Multi-select state for the cow list, used by bulk actions (vaccination, label printing). */
export function useCowSelection(): CowSelection {
  const [selected, setSelected] = useState<Set<number>>(() => new Set());

  const has = useCallback((id: number) => selected.has(id), [selected]);

  const toggle = useCallback((id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const setMany = useCallback((ids: number[], on: boolean) => {
    setSelected((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });
  }, []);

  const clear = useCallback(() => setSelected(new Set()), []);
  const ids = useMemo(() => [...selected], [selected]);

  return { ids, has, toggle, setMany, clear, count: selected.size };
}
