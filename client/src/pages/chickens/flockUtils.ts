import { formatNumber, type FlockDTO, type FlockSortField } from '@kopeja/shared';

export const FLOCK_STATUS_OPTIONS = [
  { value: 'ACTIVE', label: 'Aktive' },
  { value: 'ARCHIVED', label: 'Të arkivuara' },
  { value: 'ALL', label: 'Të gjitha' },
] as const;

export type FlockSortOption = { value: string; label: string; sort: FlockSortField; order: 'asc' | 'desc' };

export const FLOCK_SORT_OPTIONS: FlockSortOption[] = [
  { value: 'name:asc', label: 'Emri (A–Z)', sort: 'name', order: 'asc' },
  { value: 'name:desc', label: 'Emri (Z–A)', sort: 'name', order: 'desc' },
  { value: 'currentCount:desc', label: 'Më shumë pula', sort: 'currentCount', order: 'desc' },
  { value: 'currentCount:asc', label: 'Më pak pula', sort: 'currentCount', order: 'asc' },
  { value: 'acquiredDate:desc', label: 'Marrë së fundmi', sort: 'acquiredDate', order: 'desc' },
  { value: 'acquiredDate:asc', label: 'Marrë më herët', sort: 'acquiredDate', order: 'asc' },
  { value: 'createdAt:desc', label: 'Shtuar së fundmi', sort: 'createdAt', order: 'desc' },
];

/** "1 pulë", "44 pula" */
export function birdCount(n: number): string {
  return n === 1 ? '1 pulë' : `${formatNumber(n)} pula`;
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

export const MORTALITY_CAUSES = ['Sëmundje', 'Grabitqar', 'Të ftohtit', 'Nxehtësia', 'Lëndim', 'Shkaqe të panjohura'];
