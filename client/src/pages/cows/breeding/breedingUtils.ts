import type { QueryClient } from '@tanstack/react-query';
import { Baby, Flame, Stethoscope, Syringe, type LucideIcon } from 'lucide-react';
import {
  sq,
  type BreedingDisplayStatus,
  type BreedingEventDTO,
  type BreedingKind,
  type CowBreedingDTO,
} from '@kopeja/shared';
import { keys } from '@/lib/queries';

export const KIND_ICONS: Record<BreedingKind, LucideIcon> = {
  HEAT: Flame,
  INSEMINATION: Syringe,
  PREGNANCY_CHECK: Stethoscope,
  CALVING: Baby,
};

/** Soft colour per kind for the timeline icons. */
export const KIND_TONES: Record<BreedingKind, string> = {
  HEAT: 'bg-pink-100 text-pink-800',
  INSEMINATION: 'bg-sky-100 text-sky-800',
  PREGNANCY_CHECK: 'bg-forest-100 text-forest-700',
  CALVING: 'bg-earth-100 text-earth-700',
};

/** Badge colours for the big status pill (matches the small pills in lists). */
export const STATUS_STYLES: Record<BreedingDisplayStatus | 'none', string> = {
  PREGNANT: 'border-sky-200 bg-sky-100 text-sky-900',
  INSEMINATED: 'border-sky-200 bg-sky-50 text-sky-800',
  NOT_PREGNANT: 'border-stone-200 bg-stone-100 text-stone-700',
  IN_HEAT: 'border-pink-200 bg-pink-100 text-pink-900',
  DRY: 'border-stone-300 bg-stone-200 text-stone-800',
  none: 'border-border bg-muted text-muted-foreground',
};

export const statusLabel = (s: BreedingDisplayStatus | null): string => sq.breeding.status[s ?? 'none'];
export const statusHint = (s: BreedingDisplayStatus | null): string => sq.breeding.statusHint[s ?? 'none'];

/** After any breeding change: store the fresh data and refresh everything that shows breeding state. */
export function applyBreedingResult(qc: QueryClient, cowId: number, data: CowBreedingDTO) {
  qc.setQueryData(keys.breeding(cowId), data);
  void qc.invalidateQueries({ queryKey: ['cows'] }); // profile badge, list badges, family, timeline
  void qc.invalidateQueries({ queryKey: keys.dashboard }); // reminders
  void qc.invalidateQueries({ queryKey: ['milk'] }); // dry cows etc.
}

/** Calves of a calving that are alive and still have no profile of their own. */
export function calvesWithoutProfile(event: BreedingEventDTO) {
  return event.calves.filter((c) => c.bornAlive && !c.cow);
}

/** The most recently created calving event (highest id), used right after saving a calving. */
export function newestCalving(data: CowBreedingDTO): BreedingEventDTO | null {
  return data.events.filter((e) => e.kind === 'CALVING').sort((a, b) => b.id - a.id)[0] ?? null;
}
