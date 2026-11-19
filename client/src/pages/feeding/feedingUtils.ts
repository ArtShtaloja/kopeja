import { useQueryClient } from '@tanstack/react-query';
import type { AnimalRef, FeedingPlanItemDTO, Species } from '@kopeja/shared';
import { cowPhotoUrl, flockPhotoUrl, keys } from '@/lib/queries';

const num = (n: number, max = 3) => n.toLocaleString('de-DE', { maximumFractionDigits: max });

/** 7 -> "7 kg", 0.115 -> "0,115 kg" */
export const fmtKg = (n: number) => `${num(n)} kg`;

/** 0.115 -> "115 g" */
export const fmtGrams = (kg: number) => `${num(kg * 1000, 0)} g`;

/** Price per kg: "0,15 €" (up to 3 decimals when needed). */
export const fmtPrice = (n: number) => `${n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 3 })} €`;

/** Item as text: cows "Sanë 7 kg", chickens "Përzierje për pula vezë 115 g". */
export function itemAmount(item: FeedingPlanItemDTO, species: Species): string {
  return species === 'CHICKEN' ? fmtGrams(item.dailyAmount) : fmtKg(item.dailyAmount);
}

export const animalHref = (a: AnimalRef) => (a.kind === 'cow' ? `/lopet/${a.id}` : `/pulat/${a.id}`);

export function animalPhoto(a: AnimalRef): string | null {
  if (!a.photoId) return null;
  return a.kind === 'cow' ? cowPhotoUrl(a.photoId, true) : flockPhotoUrl(a.id, true);
}

/** Refreshes everything that depends on feeding: plans, overview, tabs, profile timelines. */
export function useInvalidateFeeding() {
  const qc = useQueryClient();
  return () => {
    void qc.invalidateQueries({ queryKey: keys.feeding });
    void qc.invalidateQueries({ queryKey: keys.feedTypes });
    void qc.invalidateQueries({ queryKey: ['cows'] });
    void qc.invalidateQueries({ queryKey: ['flocks'] });
  };
}
