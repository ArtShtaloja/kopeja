import { useQuery } from '@tanstack/react-query';
import type { CowListItem, FlockDTO, Paged } from '@kopeja/shared';
import { api } from '@/lib/api';

/** Pages through a list endpoint (100 per request, the server maximum) until everything is loaded. */
async function loadAll<T>(url: string, params: Record<string, string>): Promise<T[]> {
  const out: T[] = [];
  for (let page = 1; ; page += 1) {
    const res = await api.get<Paged<T>>(url, { ...params, page, pageSize: 100 });
    out.push(...res.items);
    if (page >= res.totalPages) break;
  }
  return out;
}

/** Every cow of the farm (all statuses), ordered by ear tag. */
export function usePrintCows() {
  return useQuery({
    queryKey: ['cows', 'print-all'],
    queryFn: () => loadAll<CowListItem>('/cows', { status: 'ALL', sort: 'earTag', order: 'asc' }),
    staleTime: 30_000,
  });
}

/** Every flock (all statuses), ordered by name. */
export function usePrintFlocks() {
  return useQuery({
    queryKey: ['flocks', 'print-all'],
    queryFn: () => loadAll<FlockDTO>('/flocks', { status: 'ALL', sort: 'name', order: 'asc' }),
    staleTime: 30_000,
  });
}

/** Inactive animals are never printed by default: sold/dead/slaughtered cows; archived flocks or flocks without hens. */
export const isActiveCow = (c: CowListItem) => c.status === 'ACTIVE';
export const isActiveFlock = (f: FlockDTO) => f.status === 'ACTIVE' && f.currentCount > 0;
