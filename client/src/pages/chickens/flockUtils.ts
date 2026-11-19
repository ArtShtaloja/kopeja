import { formatNumber, sq, type FlockDTO, type FlockSortField } from '@kopeja/shared';

export const FLOCK_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: sq.flocks.status.ACTIVE },
  { value: 'ARCHIVED', label: sq.flocks.status.ARCHIVED },
  { value: 'ALL', label: sq.flocks.status.ALL },
] as const;

export type FlockSortOption = { value: string; label: string; sort: FlockSortField; order: 'asc' | 'desc' };

const sortOption = (value: keyof typeof sq.flocks.sortOptions): FlockSortOption => {
  const [sort, order] = value.split(':') as [FlockSortField, 'asc' | 'desc'];
  return { value, label: sq.flocks.sortOptions[value], sort, order };
};

export const FLOCK_SORT_OPTIONS: FlockSortOption[] = (
  Object.keys(sq.flocks.sortOptions) as (keyof typeof sq.flocks.sortOptions)[]
).map(sortOption);

/** "1 pulë", "44 pula" */
export function birdCount(n: number): string {
  return n === 1 ? sq.flocks.birds.one : sq.flocks.birds.many(formatNumber(n));
}

/** Share of the starting birds that died, in percent (null when it cannot be computed). */
export function mortalityPercent(flock: Pick<FlockDTO, 'startingCount' | 'mortalityTotal'>): number | null {
  if (flock.startingCount <= 0) return null;
  return (flock.mortalityTotal / flock.startingCount) * 100;
}

/** 2.857 -> "2,9 %" */
export function formatPercent(n: number | null): string {
  if (n === null) return '—';
  return `${n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

/** Share of starting birds still in the flock, 0–100. */
export function alivePercent(flock: Pick<FlockDTO, 'startingCount' | 'currentCount'>): number {
  if (flock.startingCount <= 0) return 0;
  return Math.max(0, Math.min(100, (flock.currentCount / flock.startingCount) * 100));
}

/** Pill-style tab classes (the default shadcn tabs are too small for gloves and phones). */
export const PILL_TABS_LIST =
  'group-data-horizontal/tabs:h-auto w-full justify-start gap-1 overflow-x-auto rounded-2xl bg-secondary/70 p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden';
export const PILL_TABS_TRIGGER =
  'h-11 flex-none rounded-xl px-4 text-sm font-semibold data-active:bg-card data-active:text-forest-800 data-active:shadow-soft';

export const MORTALITY_CAUSES = sq.flocks.mortality.causes;
